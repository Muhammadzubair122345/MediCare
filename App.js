// import { StyleSheet, Text, View } from 'react-native'
// import React from 'react'

// const App = () => {
//     return (
//         <View>
//             <Text>App</Text>
//         </View>
//     )
// }

// export default App

// const styles = StyleSheet.create({})


import React from 'react';
import AppNavigator from './src/navigations/AppNavigator';
import Toast from 'react-native-toast-message';
import { useEffect } from 'react';
import initNotifications from './src/notifications';


const App = () => {
    useEffect(() => {
        // initialize notifications (messaging + notifee)
        initNotifications().catch(() => { /* ignore init errors */ });
    }, []);

    return (
        <>
            <AppNavigator />
            <Toast />
        </>
    );
};

export default App;