// The app's entry point: expo-router's, plus the Android home screen widget.
//
// The widget is drawn by a headless task that Android can start with the app
// closed, so its handler has to be registered here, before any screen, rather
// than from inside the React tree.
import 'expo-router/entry';
import { Platform } from 'react-native';

if (Platform.OS === 'android') {
  const { registerWidgetTaskHandler } = require('react-native-android-widget');
  const { widgetTaskHandler } = require('./src/widget/taskHandler');
  registerWidgetTaskHandler(widgetTaskHandler);
}
