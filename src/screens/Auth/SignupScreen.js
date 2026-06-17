import React, { useState } from 'react';
import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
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
    ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';

const GENDERS = ['Male', 'Female', 'Other'];

const SignupScreen = ({ navigation }) => {
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [dob, setDob] = useState('');
    const [gender, setGender] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPass, setConfirmPass] = useState('');
    const [showPass, setShowPass] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [agreed, setAgreed] = useState(false);
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);

    // ── Validation ──────────────────────────────────────────
    const validate = () => {
        const e = {};
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!fullName.trim()) e.fullName = 'Full name is required';
        if (!email.trim()) e.email = 'Email is required';
        else if (!emailRegex.test(email)) e.email = 'Enter a valid email';
        if (!phone.trim()) e.phone = 'Phone number is required';
        else if (phone.length < 11) e.phone = 'Invalid number: must be 11 digits';
        if (!dob.trim()) e.dob = 'Date of birth is required';
        if (!gender) e.gender = 'Please select a gender';
        if (!password) e.password = 'Password is required';
        else if (password.length < 8) e.password = 'Minimum 8 characters';
        else if (!/^[A-Z]/.test(password)) e.password = 'First letter must be uppercase';
        else if (!/@/.test(password)) e.password = 'Must include @ special character';
        if (!confirmPass) e.confirmPass = 'Please confirm your password';
        else if (password !== confirmPass) e.confirmPass = 'Passwords do not match';
        if (!agreed) e.agreed = 'Please accept the terms to continue';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    // ── Create Account ──────────────────────────────────────
    const handleSignUp = async () => {
        if (!validate()) return;
        setLoading(true);
        setErrors(e => ({ ...e, api: undefined }));
        try {
            // Create user with email and password
            const userCredential = await auth().createUserWithEmailAndPassword(email, password);
            const { uid } = userCredential.user;
            // Store user profile in Firestore
            await firestore().collection('users').doc(uid).set({
                fullName,
                email,
                phone,
                dob,
                gender,
                createdAt: firestore.FieldValue.serverTimestamp(),
            });
            setLoading(false);
            toastUtils.showSuccess('Account created!', 'Please log in to continue.');
            navigation.replace('Login');
        } catch (error) {
            let msg = 'Signup failed. Please try again.';
            if (error.code === 'auth/email-already-in-use') msg = 'Email already in use.';
            else if (error.code === 'auth/invalid-email') msg = 'Invalid email address.';
            else if (error.code === 'auth/weak-password') msg = 'Password is too weak.';
            setErrors(e => ({ ...e, api: msg }));
            toastUtils.showError('Signup failed', msg);
            setLoading(false);
        }
    };

    return (
        <KeyboardAvoidingView
            style={styles.root}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
            <StatusBar barStyle="light-content" backgroundColor="#0D1B2A" />

            {/* ── HEADER ── */}
            <View style={styles.header}>
                <View style={styles.blobTR} />
                <View style={styles.blobTRSmall} />
                <View style={styles.blobBL} />
                <View style={styles.statusGap} />
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backRow}>
                    <Text style={styles.backIcon}>←</Text>
                    <Text style={styles.backLabel}>Back</Text>
                </TouchableOpacity>
                <Text style={styles.headTitle}>Create Account</Text>
                <Text style={styles.headSub}>Join MediCare and never miss a dose</Text>
            </View>

            {/* ── FORM ── */}
            <ScrollView
                style={styles.formScroll}
                contentContainerStyle={styles.formContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                bounces={false}
            >
                {/* API error banner */}
                {errors.api ? (
                    <View style={styles.apiBanner}>
                        <Text style={styles.apiBannerText}>{errors.api}</Text>
                    </View>
                ) : null}

                {/* Full Name */}
                <Text style={styles.label}>FULL NAME</Text>
                <View style={[styles.inputRow, errors.fullName && styles.inputRowError]}>
                    <Icon name="person-outline" size={18} color="#B0BEC8" style={styles.icon} />
                    <TextInput
                        style={styles.input}
                        placeholder="Your full name"
                        placeholderTextColor="#B0BEC8"
                        value={fullName}
                        onChangeText={t => { setFullName(t); setErrors(e => ({ ...e, fullName: undefined })); }}
                        autoCapitalize="words"
                        autoCorrect={false}
                    />
                </View>
                {errors.fullName ? <Text style={styles.errText}>{errors.fullName}</Text> : null}

                {/* Email */}
                <Text style={[styles.label, styles.mt18]}>EMAIL ADDRESS</Text>
                <View style={[styles.inputRow, errors.email && styles.inputRowError]}>
                    <Icon name="mail-outline" size={18} color="#B0BEC8" style={styles.icon} />
                    <TextInput
                        style={styles.input}
                        placeholder="you@example.com"
                        placeholderTextColor="#B0BEC8"
                        value={email}
                        onChangeText={t => { setEmail(t); setErrors(e => ({ ...e, email: undefined })); }}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoCorrect={false}
                    />
                </View>
                {errors.email ? <Text style={styles.errText}>{errors.email}</Text> : null}

                {/* Phone Number */}
                <Text style={[styles.label, styles.mt18]}>PHONE NUMBER</Text>
                <View style={[styles.inputRow, errors.phone && styles.inputRowError]}>
                    <Icon name="call-outline" size={18} color="#B0BEC8" style={styles.icon} />
                    <TextInput
                        style={styles.input}
                        placeholder="03XXXXXXXXX"
                        placeholderTextColor="#B0BEC8"
                        value={phone}
                        onChangeText={t => {
                            // Only allow digits, max 11
                            const digits = t.replace(/\D/g, '').slice(0, 11);
                            setPhone(digits);
                            setErrors(e => ({ ...e, phone: undefined }));
                        }}
                        keyboardType="phone-pad"
                        maxLength={11}
                    />
                </View>
                {errors.phone ? <Text style={styles.errText}>{errors.phone}</Text> : null}

                {/* Date of Birth */}
                <Text style={[styles.label, styles.mt18]}>DATE OF BIRTH</Text>
                <View style={[styles.inputRow, errors.dob && styles.inputRowError]}>
                    <Icon name="calendar-outline" size={18} color="#B0BEC8" style={styles.icon} />
                    <TextInput
                        style={styles.input}
                        placeholder="DD/MM/YYYY"
                        placeholderTextColor="#B0BEC8"
                        value={dob}
                        onChangeText={t => {
                            const digits = t.replace(/\D/g, '').slice(0, 8);
                            let formatted = digits;
                            if (digits.length > 4) {
                                formatted = digits.slice(0, 2) + '/' + digits.slice(2, 4) + '/' + digits.slice(4);
                            } else if (digits.length > 2) {
                                formatted = digits.slice(0, 2) + '/' + digits.slice(2);
                            }
                            setDob(formatted);
                            setErrors(e => ({ ...e, dob: undefined }));
                        }}
                        keyboardType="numeric"
                        maxLength={10}
                    />
                </View>
                {errors.dob ? <Text style={styles.errText}>{errors.dob}</Text> : null}

                {/* Gender */}
                <Text style={[styles.label, styles.mt18]}>GENDER</Text>
                <View style={styles.genderRow}>
                    {GENDERS.map(g => (
                        <TouchableOpacity
                            key={g}
                            style={[
                                styles.genderChip,
                                gender === g && styles.genderChipActive,
                                errors.gender && !gender && styles.genderChipError,
                            ]}
                            onPress={() => { setGender(g); setErrors(e => ({ ...e, gender: undefined })); }}
                            activeOpacity={0.8}
                        >
                            <Icon
                                name={g === 'Male' ? 'male' : g === 'Female' ? 'female' : 'person'}
                                size={15}
                                color={gender === g ? '#FFFFFF' : '#7A90A4'}
                            />
                            <Text style={[styles.genderText, gender === g && styles.genderTextActive]}>
                                {g}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
                {errors.gender ? <Text style={styles.errText}>{errors.gender}</Text> : null}

                {/* Password */}
                <Text style={[styles.label, styles.mt18]}>PASSWORD</Text>
                <View style={[styles.inputRow, errors.password && styles.inputRowError]}>
                    <Icon name="lock-closed-outline" size={18} color="#B0BEC8" style={styles.icon} />
                    <TextInput
                        style={styles.input}
                        placeholder="Min. 6 characters"
                        placeholderTextColor="#B0BEC8"
                        value={password}
                        onChangeText={t => { setPassword(t); setErrors(e => ({ ...e, password: undefined })); }}
                        secureTextEntry={!showPass}
                        autoCapitalize="none"
                    />
                    <TouchableOpacity
                        onPress={() => setShowPass(v => !v)}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                        <Icon name={showPass ? 'eye-off-outline' : 'eye-outline'} size={20} color="#B0BEC8" />
                    </TouchableOpacity>
                </View>
                {errors.password ? <Text style={styles.errText}>{errors.password}</Text> : null}

                {/* Confirm Password */}
                <Text style={[styles.label, styles.mt18]}>CONFIRM PASSWORD</Text>
                <View style={[styles.inputRow, errors.confirmPass && styles.inputRowError]}>
                    <Icon name="shield-checkmark-outline" size={18} color="#B0BEC8" style={styles.icon} />
                    <TextInput
                        style={styles.input}
                        placeholder="Re-enter your password"
                        placeholderTextColor="#B0BEC8"
                        value={confirmPass}
                        onChangeText={t => { setConfirmPass(t); setErrors(e => ({ ...e, confirmPass: undefined })); }}
                        secureTextEntry={!showConfirm}
                        autoCapitalize="none"
                    />
                    <TouchableOpacity
                        onPress={() => setShowConfirm(v => !v)}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                        <Icon name={showConfirm ? 'eye-off-outline' : 'eye-outline'} size={20} color="#B0BEC8" />
                    </TouchableOpacity>
                </View>
                {errors.confirmPass ? <Text style={styles.errText}>{errors.confirmPass}</Text> : null}

                {/* Terms checkbox */}
                <TouchableOpacity
                    style={styles.termsRow}
                    onPress={() => { setAgreed(v => !v); setErrors(e => ({ ...e, agreed: undefined })); }}
                    activeOpacity={0.8}
                >
                    <View style={[styles.checkbox, agreed && styles.checkboxChecked]}>
                        {agreed && <Text style={styles.checkboxTick}>✓</Text>}
                    </View>
                    <Text style={styles.termsText}>
                        I agree to the{' '}
                        <Text style={styles.termsLink}>Terms of Service</Text>
                        {' '}and{' '}
                        <Text style={styles.termsLink}>Privacy Policy</Text>
                    </Text>
                </TouchableOpacity>
                {errors.agreed ? <Text style={styles.errText}>{errors.agreed}</Text> : null}

                {/* Create Account Button */}
                <TouchableOpacity
                    style={[styles.createBtn, loading && styles.createBtnBusy]}
                    onPress={handleSignUp}
                    activeOpacity={0.85}
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text style={styles.createBtnText}>Create Account</Text>
                    )}
                </TouchableOpacity>

                {/* Login link */}
                <TouchableOpacity
                    style={styles.loginRow}
                    onPress={() => navigation.navigate('Login')}
                >
                    <Text style={styles.loginText}>
                        Already have an account?{'  '}
                        <Text style={styles.loginLink}>Sign In</Text>
                    </Text>
                </TouchableOpacity>

            </ScrollView>
        </KeyboardAvoidingView>
    );
};

export default SignupScreen;

// ═══════════════════════════════════════════
//  STYLESHEET
// ═══════════════════════════════════════════
const styles = StyleSheet.create({

    root: { flex: 1, backgroundColor: '#F4F7FB' },

    // Header
    header: {
        backgroundColor: '#0D1B2A',
        paddingHorizontal: 26,
        paddingBottom: 42,
        overflow: 'hidden',
    },
    statusGap: { height: Platform.OS === 'android' ? 22 : 52 },
    blobTR: {
        position: 'absolute', width: 230, height: 230, borderRadius: 115,
        backgroundColor: '#00A88C', opacity: 0.2, top: -72, right: -62,
    },
    blobTRSmall: {
        position: 'absolute', width: 125, height: 125, borderRadius: 63,
        backgroundColor: '#00C9A7', opacity: 0.13, top: 12, right: 82,
    },
    blobBL: {
        position: 'absolute', width: 150, height: 150, borderRadius: 75,
        backgroundColor: '#00C9A7', opacity: 0.07, bottom: -55, left: -45,
    },
    backRow: {
        flexDirection: 'row', alignItems: 'center', gap: 6,
        marginBottom: 28, alignSelf: 'flex-start', marginTop: 20,
    },
    backIcon: { fontSize: 18, color: '#FFFFFF', fontWeight: '700', bottom: 2 },
    backLabel: { fontSize: 15, color: '#FFFFFF', fontWeight: '600' },
    headTitle: {
        fontSize: 36, fontWeight: '900', color: '#FFFFFF',
        fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
        letterSpacing: -0.5, lineHeight: 42, marginBottom: 6,
    },
    headSub: { fontSize: 15, color: 'rgba(255,255,255,0.50)', fontWeight: '400', lineHeight: 22 },

    // Form
    formScroll: {
        flex: 1, backgroundColor: '#F4F7FB',
        borderTopLeftRadius: 28, borderTopRightRadius: 28, marginTop: -22,
    },
    formContent: { paddingHorizontal: 26, paddingTop: 32, paddingBottom: 50 },

    // API banner
    apiBanner: {
        backgroundColor: '#FFF0F0', borderRadius: 12,
        paddingHorizontal: 14, paddingVertical: 12, marginBottom: 18,
        borderLeftWidth: 4, borderLeftColor: '#FF5252',
    },
    apiBannerText: { fontSize: 13, color: '#FF5252', fontWeight: '600' },

    // Labels & spacing
    label: { fontSize: 11, fontWeight: '800', color: '#7A90A4', letterSpacing: 1.4, marginBottom: 9 },
    mt18: { marginTop: 18 },

    // Input row
    inputRow: {
        flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF',
        borderRadius: 14, borderWidth: 1.5, borderColor: '#E2EAF4',
        paddingHorizontal: 14, height: 54, gap: 10,
        shadowColor: '#000000', shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04, shadowRadius: 6, elevation: 2,
    },
    inputRowError: { borderColor: '#FF5252', borderWidth: 2 },
    icon: { width: 22, textAlign: 'center' },
    input: { flex: 1, fontSize: 15, color: '#0D1B2A', fontWeight: '500', paddingVertical: 0 },

    // Gender chips
    genderRow: { flexDirection: 'row', gap: 10 },
    genderChip: {
        flex: 1, flexDirection: 'row', alignItems: 'center',
        justifyContent: 'center', gap: 6, height: 46,
        borderRadius: 12, borderWidth: 1.5, borderColor: '#E2EAF4',
        backgroundColor: '#FFFFFF',
        shadowColor: '#000000', shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04, shadowRadius: 6, elevation: 2,
    },
    genderChipActive: { backgroundColor: '#00C9A7', borderColor: '#00C9A7' },
    genderChipError: { borderColor: '#FF5252', borderWidth: 2 },
    genderText: { fontSize: 14, fontWeight: '600', color: '#7A90A4' },
    genderTextActive: { color: '#FFFFFF' },

    // Error text
    errText: { fontSize: 12, color: '#FF5252', fontWeight: '600', marginTop: 6, marginLeft: 2 },

    // Terms
    termsRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginTop: 22 },
    checkbox: {
        width: 22, height: 22, borderRadius: 6, borderWidth: 2,
        borderColor: '#CBD5E0', backgroundColor: '#FFFFFF',
        alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1,
    },
    checkboxChecked: { backgroundColor: '#00C9A7', borderColor: '#00C9A7' },
    checkboxTick: { fontSize: 13, color: '#FFFFFF', fontWeight: '900' },
    termsText: { flex: 1, fontSize: 13, color: '#5A7080', fontWeight: '400', lineHeight: 20 },
    termsLink: { color: '#00C9A7', fontWeight: '700' },

    // Create button
    createBtn: {
        height: 54, borderRadius: 16, backgroundColor: '#00C9A7',
        alignItems: 'center', justifyContent: 'center', marginTop: 28,
        shadowColor: '#00C9A7', shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.35, shadowRadius: 12, elevation: 6,
    },
    createBtnBusy: { opacity: 0.65 },
    createBtnText: { fontSize: 16, fontWeight: '800', color: '#FFFFFF', letterSpacing: 0.3 },

    // Login link
    loginRow: { alignItems: 'center', marginTop: 22 },
    loginText: { fontSize: 14, color: '#7A90A4', fontWeight: '400' },
    loginLink: { color: '#00C9A7', fontWeight: '800' },
});
