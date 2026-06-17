import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';

import HomeScreen from '../screens/UnAuth/HomeScreen';
import MedsScreen from '../screens/UnAuth/MedsScreen';
import RemindersScreen from '../screens/UnAuth/RemindersScreen';
import HistoryScreen from '../screens/UnAuth/HistoryScreen';
import ProfileScreen from '../screens/UnAuth/ProfileScreen';

// ─── Design tokens ─────────────────────────────────────────────
const MINT = '#00C9A7';
const NAVY = '#0D1B2A';
const SLATE = '#8A9BAE';
const WHITE = '#FFFFFF';

// ─── Tab config ────────────────────────────────────────────────
// iconActive = filled icon (focused), icon = outline icon (unfocused)
const TABS = [
    { name: 'Home', label: 'Home', icon: 'home-outline', iconActive: 'home', component: HomeScreen },
    { name: 'Meds', label: 'Meds', icon: 'medical-outline', iconActive: 'medical', component: MedsScreen },
    { name: 'Reminders', label: 'Reminders', icon: 'notifications-outline', iconActive: 'notifications', component: RemindersScreen },
    { name: 'History', label: 'History', icon: 'bar-chart-outline', iconActive: 'bar-chart', component: HistoryScreen },
    { name: 'Profile', label: 'Profile', icon: 'person-outline', iconActive: 'person', component: ProfileScreen },
];

const Tab = createBottomTabNavigator();

// ── Single tab icon + label ─────────────────────────────────────
const TabIcon = ({ iconName, label, focused }) => (
    <View style={iconStyles.wrap}>
        <Icon
            name={iconName}
            size={22}
            color={focused ? MINT : SLATE}
        />
        <Text numberOfLines={1} style={[iconStyles.label, focused && iconStyles.labelFocused]}>
            {label}
        </Text>
        {focused && <View style={iconStyles.dot} />}
    </View>
);

const iconStyles = StyleSheet.create({
    wrap: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 10,
        top: 10,
        gap: 3,
    },
    label: { fontSize: 9, fontWeight: '600', color: SLATE, textAlign: 'center', width: 62 },
    labelFocused: { color: MINT, fontWeight: '800' },
    // dot: {
    //     width: 5,
    //     height: 5,
    //     borderRadius: 3,
    //     backgroundColor: MINT,
    //     marginTop: 2,
    // },
});

// ── BottomStack ─────────────────────────────────────────────────
const BottomStack = () => {
    const insets = useSafeAreaInsets();

    const bottomPadding = Platform.OS === 'android'
        ? Math.max(insets.bottom, 8)
        : insets.bottom;

    return (
        <Tab.Navigator
            initialRouteName="Home"
            screenOptions={({ route }) => {
                const tab = TABS.find(t => t.name === route.name);
                return {
                    headerShown: false,
                    tabBarHideOnKeyboard: true,
                    tabBarShowLabel: false,
                    tabBarStyle: {
                        backgroundColor: WHITE,
                        borderTopWidth: 1,
                        borderTopColor: '#DDE6F0',
                        height: Platform.OS === 'ios' ? 70 + bottomPadding : 72 + bottomPadding,
                        paddingBottom: bottomPadding,
                        elevation: 12,
                        shadowColor: NAVY,
                        shadowOffset: { width: 0, height: -3 },
                        shadowOpacity: 0.06,
                        shadowRadius: 10,
                    },
                    tabBarIcon: ({ focused }) => (
                        <TabIcon
                            iconName={focused ? tab?.iconActive : tab?.icon}
                            label={tab?.label}
                            focused={focused}
                        />
                    ),
                };
            }}
        >
            {TABS.map(tab => (
                <Tab.Screen
                    key={tab.name}
                    name={tab.name}
                    component={tab.component}
                />
            ))}
        </Tab.Navigator>
    );
};

export default BottomStack;
