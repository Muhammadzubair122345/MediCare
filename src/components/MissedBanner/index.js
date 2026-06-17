import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

const WHITE = '#FFFFFF';

const MissedBanner = ({ medicine, onLogLate }) => (
    <View style={styles.banner}>
        <Text style={styles.icon}>⚠️</Text>
        <View style={{ flex: 1 }}>
            <Text style={styles.title}>Missed Dose</Text>
            <Text style={styles.sub}>You missed {medicine} this morning</Text>
        </View>
        <TouchableOpacity style={styles.btn} onPress={onLogLate}>
            <Text style={styles.btnText}>Log Late</Text>
        </TouchableOpacity>
    </View>
);

const styles = StyleSheet.create({
    banner: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFF0F0',
        borderRadius: 14,
        padding: 14,
        marginBottom: 16,
        borderLeftWidth: 4,
        borderLeftColor: '#FF5252',
        gap: 10,
    },
    icon: { fontSize: 20 },
    title: { fontSize: 13, fontWeight: '700', color: '#D32F2F' },
    sub: { fontSize: 12, color: '#B71C1C', marginTop: 2 },
    btn: {
        backgroundColor: '#FF5252',
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 10,
    },
    btnText: { fontSize: 12, fontWeight: '700', color: WHITE },
});

export default MissedBanner;
