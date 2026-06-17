import React from 'react';
import { StatusBar, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { styles } from './SafeFlexViewStyle';

/**
 * SafeFlexView
 * Wraps screens so content is never hidden behind notch, status bar,
 * home indicator or rounded corners — on any device, any orientation.
 *
 * Props:
 *  safeTop    {bool}   – pad top    (notch / status bar)   default true
 *  safeBottom {bool}   – pad bottom (home indicator)        default true
 *  safeLeft   {bool}   – pad left   (landscape cutout)      default true
 *  safeRight  {bool}   – pad right  (landscape cutout)      default true
 *  statusBarColor  {string} – translucent status bar bg color
 *  statusBarStyle  {string} – 'dark-content' | 'light-content'
 *  containerStyle  {object} – extra styles for the outer View
 */
export default function SafeFlexView({
  children,
  containerStyle,
  safeTop = true,
  safeBottom = true,
  safeLeft = true,
  safeRight = true,
  statusBarColor = 'white',
  statusBarStyle = 'light-content',
}) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: safeTop ? insets.top : 0,
          paddingBottom: safeBottom ? insets.bottom : 30,
          paddingLeft: safeLeft ? insets.left : 0,
          paddingRight: safeRight ? insets.right : 0,
        },
        containerStyle,
      ]}
    >
      <StatusBar
        barStyle={statusBarStyle}
        translucent
        backgroundColor={statusBarColor}
      />
      <View style={{ flex: 1 }}>{children}</View>
    </View>
  );
}


// import React from 'react';

// import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
// import { StatusBar, View } from 'react-native';
// import getStyles from './SafeFlexViewStyle';
// import { Theme } from '../../libs';


// const SafeFlexView = ({
//   children,
//   isTop = true,
//   isBottom = false,
//   isTopColor,
//   isBottomColor,
//   translucent,
// }) => {
//   const insets = useSafeAreaInsets();
//   const styles = getStyles(isTopColor, isBottomColor, insets, isTop);

//   return (
//     <View style={[styles.container]}>
//       {/* <SafeAreaView edges={isTop ? [''] : ['top']} style={[styles.topFlex]} /> */}
//       <SafeAreaView
//         edges={isBottom ? [''] : ['bottom']}
//         style={styles.bottomFlex}>
//         {children}
//       </SafeAreaView>
//       {/* <StatusBar translucent barStyle="light-content"
//         backgroundColor={Theme.colors.darkPrimary} /> */}
//     </View>
//   );
// };

// export default SafeFlexView;