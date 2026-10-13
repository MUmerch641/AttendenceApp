// src/screens/LoginScreen.tsx
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Dimensions,
  StatusBar,
  Platform,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Keyboard,
  ScrollView,
  Modal,
  ActivityIndicator,
  Animated,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import LottieView from 'lottie-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Mail, Lock, Eye, EyeOff, X } from 'lucide-react-native';
import { NavigationService } from '../services/NavigationService';
import { AuthAPI } from '../api/auth';
import { SnackbarService } from '../services/SnackbarService';
import { StorageService } from '../services/StorageService';
import { NotificationService } from '../services/NotificationService';
import { Validators } from '../utils/validation';

const { width, height } = Dimensions.get('window');

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [lottieLoaded, setLottieLoaded] = useState(false);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const logoScale = useRef(new Animated.Value(0.8)).current;
  const formSlide = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    // Start animations when component mounts
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(logoScale, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(formSlide, {
        toValue: 0,
        duration: 700,
        delay: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handleLogin = async () => {
    setLoading(true);
    try {
      const response = await AuthAPI.login({ email: email.trim(), password });

      if (response.isSuccess) {
        // Extract access token
        const accessToken = response.data?.access_token || response.data?.token;

        if (accessToken) {
          // Only save access token, refresh token is unknown from new API, so we mock it or save only access
          await StorageService.saveTokens({ accessToken, refreshToken: '' });

          // Temporary save of token to apiClient implicitly by StorageService for the next call
          // Fetch user profile
          try {
            const profileResponse = await AuthAPI.profile();
            if (profileResponse.isSuccess && profileResponse.data) {
              await StorageService.saveUserData(profileResponse.data);
            } else {
              throw new Error('Failed to fetch profile details');
            }
          } catch (profileError) {
            throw new Error('Could not retrieve user profile');
          }
        } else {
          throw new Error('Login failed: No access token received');
        }

        // Initialize notifications (this will request permission)
        try {
          await NotificationService.initialize();
        } catch (error) {
          // Don't block login if notifications fail
        }

        // Update authentication state in NavigationService
        NavigationService.setAuthenticated(true);

        SnackbarService.showSuccess(response.message || 'Login successful!');
        NavigationService.reset([{ name: 'Dashboard' }]);
      } else {
        SnackbarService.showError(response.message || 'Login failed');
      }
    } catch (error: any) {
      const message = error.response?.data?.message || 'Login failed. Please check your credentials';
      SnackbarService.showError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    // Validate email
    const emailValidation = Validators.email(forgotEmail);
    if (!emailValidation.isValid) {
      SnackbarService.showError(emailValidation.error || 'Invalid email');
      return;
    }

    setForgotLoading(true);
    try {
      const response = await AuthAPI.forget({ email: forgotEmail.trim() });

      if (response.isSuccess) {
        SnackbarService.showSuccess(response.message || 'Password reset email sent!');
        setModalVisible(false);
        setForgotEmail('');
      } else {
        SnackbarService.showError(response.message || 'Failed to send reset email');
      }
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to send reset email';
      SnackbarService.showError(message);
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      {/* Gradient Background */}
      <LinearGradient
        colors={['#E8ECFF', '#F5F7FF', '#FFFFFF']}
        style={StyleSheet.absoluteFill}
      />

      {/* Floating Blobs */}
      <View style={styles.blobContainer}>
        <View style={styles.blob1} />
        <View style={styles.blob2} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <ScrollView
            contentContainerStyle={{ flexGrow: 1 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.inner}>

              {/* Engaging Lottie Animation (Same Feel as Welcome) */}
              <Animated.View style={[
                styles.lottieContainer,
                {
                  opacity: fadeAnim,
                  transform: [{ scale: logoScale }],
                }
              ]}>
                {!lottieLoaded && (
                  <View style={styles.lottieLoader}>
                    <ActivityIndicator size="large" color="#5B4BFF" />
                  </View>
                )}
                <LottieView
                  source={{ uri: 'https://lottie.host/4d2c16df-7b8c-43bc-8e9b-df196d6d0cc6/IRu5CA0oNT.lottie' }}
                  autoPlay
                  loop
                  speed={0.8}
                  style={styles.lottie}
                  resizeMode="cover"
                  onAnimationLoaded={() => setLottieLoaded(true)}
                />
              </Animated.View>

              {/* Logo */}
              <Animated.View style={[
                styles.logoContainer,
                {
                  opacity: fadeAnim,
                  transform: [{ translateY: slideAnim }],
                }
              ]}>
                <Text style={styles.logoMain}>leohours</Text>
              </Animated.View>

              <Animated.Text style={[
                styles.title,
                {
                  opacity: fadeAnim,
                  transform: [{ translateY: slideAnim }],
                }
              ]}>Welcome back!</Animated.Text>
              <Animated.Text style={[
                styles.subtitle,
                {
                  opacity: fadeAnim,
                  transform: [{ translateY: slideAnim }],
                }
              ]}>Log in to track your time</Animated.Text>

              {/* Form Card */}
              <Animated.View style={[
                styles.formCard,
                {
                  opacity: fadeAnim,
                  transform: [{ translateY: formSlide }],
                }
              ]}>
                <View style={styles.inputWrapper}>
                  <Mail size={20} color="#64748B" strokeWidth={2} />
                  <TextInput
                    style={styles.input}
                    placeholder="Work Email"
                    placeholderTextColor="#94A3B8"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={email}
                    onChangeText={setEmail}
                  />
                </View>

                <View style={styles.inputWrapper}>
                  <Lock size={20} color="#64748B" strokeWidth={2} />
                  <TextInput
                    style={styles.input}
                    placeholder="Password"
                    placeholderTextColor="#94A3B8"
                    secureTextEntry={!showPassword}
                    value={password}
                    onChangeText={setPassword}
                  />
                  <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                    {showPassword ? <EyeOff size={20} color="#64748B" /> : <Eye size={20} color="#64748B" />}
                  </TouchableOpacity>
                </View>

                <TouchableOpacity style={styles.forgot} onPress={() => setModalVisible(true)}>
                  <Text style={styles.forgotText}>Forgot Password?</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.loginBtn} onPress={handleLogin} disabled={loading}>
                  {loading ? (
                    <ActivityIndicator color="#FFF" />
                  ) : (
                    <Text style={styles.loginBtnText}>Log In</Text>
                  )}
                </TouchableOpacity>

              </Animated.View>
            </View>
          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>

      {/* Forgot Password Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setModalVisible(false)}
            >
              <X size={24} color="#64748B" />
            </TouchableOpacity>

            <Text style={styles.modalTitle}>Reset Password</Text>
            <Text style={styles.modalSubtitle}>Enter your email to receive reset instructions</Text>

            <View style={styles.inputWrapper}>
              <Mail size={20} color="#64748B" strokeWidth={2} />
              <TextInput
                style={styles.input}
                placeholder="Work Email"
                placeholderTextColor="#94A3B8"
                keyboardType="email-address"
                autoCapitalize="none"
                value={forgotEmail}
                onChangeText={setForgotEmail}
              />
            </View>

            <TouchableOpacity
              style={styles.resetBtn}
              onPress={handleForgotPassword}
              disabled={forgotLoading}
            >
              {forgotLoading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.resetBtnText}>Send Reset Email</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  inner: { flex: 1, paddingHorizontal: 24, paddingTop: 40 },

  blobContainer: { ...StyleSheet.absoluteFillObject, top: -120 },
  blob1: { position: 'absolute', top: 60, left: -100, width: 340, height: 340, borderRadius: 170, backgroundColor: '#5B4BFF18' },
  blob2: { position: 'absolute', top: 200, right: -120, width: 380, height: 380, borderRadius: 190, backgroundColor: '#FF7A0018' },

  lottieContainer: {
    width: width * 0.5,
    height: width * 0.4,
    alignSelf: 'center',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 20,
  },
  lottie: { width: '100%', height: '100%' },
  lottieLoader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    zIndex: 1,
  },

  logoContainer: { flexDirection: 'row', justifyContent: 'center', marginBottom: 16 },
  logoMain: { fontSize: 42, color: '#5B4BFF', fontWeight: '900', letterSpacing: 1 },

  title: { fontSize: 28, fontWeight: '800', color: '#0B1226', textAlign: 'center', marginBottom: 8 },
  subtitle: { fontSize: 16, color: '#64748B', textAlign: 'center', marginBottom: 32 },

  formCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderRadius: 28,
    padding: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.12,
    shadowRadius: 32,
    elevation: 20,
  },

  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  input: { flex: 1, paddingVertical: 16, fontSize: 16, color: '#0F172A' },

  forgot: { alignSelf: 'flex-end', marginBottom: 20 },
  forgotText: { color: '#5B4BFF', fontWeight: '600', fontSize: 14 },

  loginBtn: {
    backgroundColor: '#5B4BFF',
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 20,
  },
  loginBtnText: { color: '#FFF', fontSize: 18, fontWeight: '700' },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderRadius: 28,
    padding: 28,
    width: '90%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 32,
    elevation: 20,
  },
  closeButton: {
    alignSelf: 'flex-end',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0B1226',
    textAlign: 'center',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 16,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 24,
  },
  resetBtn: {
    backgroundColor: '#5B4BFF',
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 20,
  },
  resetBtnText: { color: '#FFF', fontSize: 18, fontWeight: '700' },

});