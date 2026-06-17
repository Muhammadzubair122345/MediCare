import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const SLATE = '#4A6070';
const WHITE = '#FFFFFF';
const BORDER = '#DDE6F0';

const EmptySlot = ({ slot }) => (
    <View style={styles.box}>
        <Text style={styles.icon}>💊</Text>
        <Text style={styles.text}>No medications for {slot}</Text>
    </View>
);

const styles = StyleSheet.create({
    box: {
        alignItems: 'center',
        paddingVertical: 44,
        backgroundColor: WHITE,
        borderRadius: 16,
        borderWidth: 1.5,
        borderColor: BORDER,
        borderStyle: 'dashed',
    },
    icon: { fontSize: 32, marginBottom: 10 },
    text: { fontSize: 14, color: SLATE, fontWeight: '500' },
});

export default EmptySlot;
