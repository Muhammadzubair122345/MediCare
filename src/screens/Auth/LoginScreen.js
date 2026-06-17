
import React, { useState } from 'react';
import auth from '@react-native-firebase/auth';
import toastUtils from '../../constants/toastUtil';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
    KeyboardAvoidingView,
    Platform,
    StatusBar,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';

const LoginScreen = ({ navigation }) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPass, setShowPass] = useState(false);
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);

    // ── Validation ──────────────────────────────────────────
    const validate = () => {
        const e = {};
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!email.trim()) e.email = 'Email is required';
        else if (!emailRegex.test(email)) e.email = 'Enter a valid email';
        if (!password) e.password = 'Password is required';
        else if (password.length < 6) e.password = 'Min 6 characters';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    // ── Sign In ─────────────────────────────────────────────
    const handleSignIn = async () => {
        if (!validate()) return;
        setLoading(true);
        setErrors(e => ({ ...e, general: null }));
        try {
            await auth().signInWithEmailAndPassword(email, password);
            setLoading(false);
            toastUtils.showSuccess('Login successful', 'Welcome back!');
            navigation.replace('Dashboard');
        } catch (error) {
            let msg = 'Login failed. Please try again.';
            if (error.code === 'auth/user-not-found') msg = 'No user found with this email.';
            else if (error.code === 'auth/wrong-password') msg = 'Incorrect password.';
            else if (error.code === 'auth/invalid-email') msg = 'Invalid email address.';
            setErrors(e => ({ ...e, general: msg }));
            toastUtils.showError('Login failed', msg);
            setLoading(false);
        }
    };

    // ── Biometric ───────────────────────────────────────────
    const handleBiometric = () => {
        // TODO: react-native-biometrics
    };

    return (
        <KeyboardAvoidingView
            style={styles.root}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
            <StatusBar barStyle="light-content" />

            <ScrollView
                contentContainerStyle={styles.scroll}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                bounces={false}
            >

                {/* ── HEADER ── */}
                <View style={styles.header}>
                    <View style={styles.blobBig} />
                    <View style={styles.blobSmall} />

                    <View style={styles.statusSpacer} />


                    <Text style={styles.title}>Welcome Back</Text>
                    <Text style={styles.subtitle}>Sign in to your MediCare account</Text>
                </View>

                {/* ── FORM ── */}
                <View style={styles.form}>

                    {/* General error */}
                    {errors.general ? (
                        <View style={styles.errorBanner}>
                            <Text style={styles.errorBannerText}>{errors.general}</Text>
                        </View>
                    ) : null}

                    {/* Email */}
                    <Text style={styles.label}>EMAIL ADDRESS</Text>
                    <View style={[styles.inputRow, errors.email && styles.inputRowError]}>
                        <Icon name="mail-outline" size={18} color="#A0B0C0" style={styles.icon} />
                        <TextInput
                            style={styles.input}
                            placeholder="Enter your email"
                            placeholderTextColor="#A0B0C0"
                            value={email}
                            onChangeText={t => { setEmail(t); setErrors(e => ({ ...e, email: null })); }}
                            keyboardType="email-address"
                            autoCapitalize="none"
                            autoCorrect={false}
                        />
                    </View>
                    {errors.email ? <Text style={styles.errorText}>{errors.email}</Text> : null}

                    {/* Password */}
                    <Text style={[styles.label, styles.labelGap]}>PASSWORD</Text>
                    <View style={[styles.inputRow, errors.password && styles.inputRowError]}>
                        <Icon name="lock-closed-outline" size={18} color="#A0B0C0" style={styles.icon} />
                        <TextInput
                            style={styles.input}
                            placeholder="Enter your password"
                            placeholderTextColor="#A0B0C0"
                            value={password}
                            onChangeText={t => { setPassword(t); setErrors(e => ({ ...e, password: null })); }}
                            secureTextEntry={!showPass}
                            autoCapitalize="none"
                        />
                        <TouchableOpacity onPress={() => setShowPass(!showPass)}>
                            <Icon name={showPass ? 'eye-off-outline' : 'eye-outline'} size={20} color="#A0B0C0" />
                        </TouchableOpacity>
                    </View>
                    {errors.password ? <Text style={styles.errorText}>{errors.password}</Text> : null}

                    {/* Forgot Password */}
                    <TouchableOpacity
                        style={styles.forgotWrap}
                        onPress={() => navigation.navigate('ForgotPassword')}
                    >
                        {/* <Text style={styles.forgotText}>Forgot Password?</Text> */}
                    </TouchableOpacity>

                    {/* Sign In Button */}
                    <TouchableOpacity
                        style={[styles.signInBtn, loading && styles.signInBtnDisabled]}
                        onPress={handleSignIn}
                        activeOpacity={0.85}
                        disabled={loading}
                    >
                        <Text style={styles.signInBtnText}>
                            {loading ? 'Signing In...' : 'Sign In'}
                        </Text>
                    </TouchableOpacity>



                    {/* Sign Up Link */}
                    <View style={styles.signUpWrap}>
                        <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
                            <Text style={styles.signUpText}>
                                Don't have an account?{' '}
                                <Text style={styles.signUpLink}>Sign Up Free</Text>
                            </Text>
                        </TouchableOpacity>
                    </View>

                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
};

export default LoginScreen;

// ═══════════════════════════════════════════════
//  STYLESHEET
// ═══════════════════════════════════════════════
const styles = StyleSheet.create({

    root: {
        flex: 1,
        backgroundColor: '#F2F5F9',
    },

    scroll: {
        flexGrow: 1,
    },

    // ── Header ──────────────────────────────────
    header: {
        backgroundColor: '#0D1B2A',
        paddingHorizontal: 26,
        paddingBottom: 38,
        overflow: 'hidden',
    },
    statusSpacer: {
        height: Platform.OS === 'android' ? 90 : 50,
    },
    blobBig: {
        position: 'absolute',
        width: 220,
        height: 220,
        borderRadius: 110,
        backgroundColor: '#00A88C',
        opacity: 0.22,
        top: -70,
        right: -55,
    },
    blobSmall: {
        position: 'absolute',
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: '#00C9A7',
        opacity: 0.14,
        top: 20,
        right: 90,
    },
    backBtn: {
        marginBottom: 26,
        alignSelf: 'flex-start',
    },
    backText: {
        fontSize: 15,
        color: '#FFFFFF',
        fontWeight: '600',
    },
    title: {
        fontSize: 36,
        fontWeight: '900',
        color: '#FFFFFF',
        fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
        letterSpacing: -0.5,
        marginBottom: 6,
    },
    subtitle: {
        fontSize: 15,
        color: 'rgba(255,255,255,0.55)',
        fontWeight: '400',
    },

    // ── Form card ───────────────────────────────
    form: {
        flex: 1,
        backgroundColor: '#F2F5F9',
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        marginTop: -20,
        paddingHorizontal: 26,
        paddingTop: 34,
        paddingBottom: 40,
    },

    // Error banner
    errorBanner: {
        backgroundColor: '#FFF0F0',
        borderRadius: 12,
        padding: 12,
        marginBottom: 16,
        borderLeftWidth: 3,
        borderLeftColor: '#FF5252',
    },
    errorBannerText: {
        fontSize: 13,
        color: '#FF5252',
        fontWeight: '500',
    },

    // ── Labels ──────────────────────────────────
    label: {
        fontSize: 11,
        fontWeight: '800',
        color: '#8A9BAE',
        letterSpacing: 1.2,
        marginBottom: 8,
    },
    labelGap: {
        marginTop: 20,
    },

    // ── Input row ───────────────────────────────
    inputRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 14,
        borderWidth: 1.5,
        borderColor: '#DDE6F0',
        paddingHorizontal: 14,
        height: 54,
        gap: 10,
    },
    inputRowError: {
        borderColor: '#FF5252',
        borderWidth: 2,
    },
    icon: {
        width: 22,
        textAlign: 'center',
    },
    input: {
        flex: 1,
        fontSize: 15,
        color: '#0D1B2A',
        fontWeight: '500',
        paddingVertical: 0,
    },
    eyeBtn: {
        fontSize: 16,
        paddingLeft: 6,
    },

    // Error text
    errorText: {
        fontSize: 12,
        color: '#FF5252',
        fontWeight: '500',
        marginTop: 5,
        marginLeft: 2,
    },

    // Forgot password
    forgotWrap: {
        alignSelf: 'flex-end',
        marginTop: 10,
        marginBottom: 22,
    },
    forgotText: {
        fontSize: 14,
        color: '#00C9A7',
        fontWeight: '700',
    },

    // ── Sign In button ───────────────────────────
    signInBtn: {
        backgroundColor: '#00C9A7',
        height: 56,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 6,
        shadowColor: '#00C9A7',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.35,
        shadowRadius: 16,
    },
    signInBtnDisabled: {
        backgroundColor: '#00A88C',
        opacity: 0.8,
    },
    signInBtnText: {
        fontSize: 17,
        fontWeight: '800',
        color: '#FFFFFF',
        letterSpacing: 0.3,
    },

    // ── Biometric button ─────────────────────────
    biometricBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        backgroundColor: '#FFFFFF',
        height: 54,
        borderRadius: 16,
        marginTop: 14,
        borderWidth: 1.5,
        borderColor: '#DDE6F0',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 6,
    },
    biometricIcon: {
        fontSize: 20,
    },
    biometricText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#0D1B2A',
    },

    // ── Sign Up link ─────────────────────────────
    signUpWrap: {
        alignItems: 'center',
        flex: 1,
        justifyContent: 'flex-end',
        paddingBottom: 20,
    },
    signUpText: {
        fontSize: 14,
        color: '#4A6070',
        fontWeight: '400',
    },
    signUpLink: {
        color: '#00C9A7',
        fontWeight: '800',
    },
});