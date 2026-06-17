import { Platform, PermissionsAndroid } from 'react-native';
import messaging from '@react-native-firebase/messaging';
import notifee, { AndroidImportance } from '@notifee/react-native';
import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import toastUtils from '../constants/toastUtil';

async function createChannel() {
    try {
        if (Platform.OS === 'android') {
            // delete existing channel first so changes (sound) are applied
            try { await notifee.deleteChannel('reminders'); } catch (e) { /* ignore if not present */ }
            await notifee.createChannel({
                id: 'reminders',
                name: 'Reminders',
                importance: AndroidImportance.HIGH,
                // use custom sound named 'bell' (must be added to native resources)
                sound: 'bell',
            });
        }
    } catch (e) { /* ignore */ }
}

async function requestPermissions() {
    try {
        await messaging().requestPermission();
    } catch (e) { /* ignore */ }
    try {
        // iOS / Android 13 notification permission
        if (notifee.requestPermission) await notifee.requestPermission();
        // Android 13+ runtime permission
        if (Platform.OS === 'android' && Platform.Version && Number(Platform.Version) >= 33) {
            try {
                await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
            } catch (e) { /* ignore */ }
        }
    } catch (e) { /* ignore */ }
}

function registerBackgroundHandler() {
    messaging().setBackgroundMessageHandler(async remoteMessage => {
        try {
            const title = remoteMessage?.notification?.title || 'Reminder';
            const body = remoteMessage?.notification?.body || remoteMessage?.data?.body || '';
            await notifee.displayNotification({
                title,
                body,
                android: { channelId: 'reminders', sound: 'bell' },
            });
        } catch (e) {
            // ignore
        }
    });
}

function registerForegroundHandler() {
    messaging().onMessage(async remoteMessage => {
        try {
            const title = remoteMessage?.notification?.title || 'Reminder';
            const body = remoteMessage?.notification?.body || remoteMessage?.data?.body || '';
            await notifee.displayNotification({
                title,
                body,
                android: { channelId: 'reminders', sound: 'bell' },
            });
        } catch (e) { /* ignore */ }
    });
}

export default async function initNotifications() {
    await createChannel();
    await requestPermissions();
    registerBackgroundHandler();
    registerForegroundHandler();
    // get FCM token (useful for server push)
    try {
        const token = await messaging().getToken();
        console.log('FCM token:', token);
        // persist token to Firestore under the current user document
        try {
            const user = auth().currentUser;
            if (user && token) {
                await firestore().collection('users').doc(user.uid).set({
                    fcmTokens: firestore.FieldValue.arrayUnion(token),
                }, { merge: true });
            }
        } catch (e) {
            // if persistence fails, just log
            console.warn('Failed to persist FCM token', e);
        }
        // show current notification permission settings
        try {
            const settings = await notifee.getNotificationSettings();
            console.log('Notification settings:', settings);
        } catch (e) { /* ignore */ }
        // listen for token refreshes and persist updates
        messaging().onTokenRefresh(async newToken => {
            try {
                const user = auth().currentUser;
                if (user && newToken) {
                    await firestore().collection('users').doc(user.uid).set({
                        fcmTokens: firestore.FieldValue.arrayUnion(newToken),
                    }, { merge: true });
                }
            } catch (e) {
                console.warn('Failed to persist refreshed FCM token', e);
            }
        });
    } catch (e) { /* ignore */ }

    // attach to global for quick manual trigger during development
    try { global.playBell = playTestNotification; } catch (e) { /* ignore */ }
}

// top-level helper so it can be imported/used elsewhere
export async function playTestNotification() {
    try {
        await notifee.displayNotification({
            title: 'Test Bell',
            body: 'Playing bell sound',
            android: { channelId: 'reminders', sound: 'bell' },
        });
    } catch (e) { console.warn('playTestNotification failed', e); }
}
