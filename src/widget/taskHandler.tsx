'use no memo';

import type { WidgetTaskHandlerProps } from 'react-native-android-widget';
import { renderBirthdayWidget, WIDGET_NAME } from './BirthdayWidget';
import { loadWidgetData } from './loadWidgetData';

// Android asks for the widget to be drawn when it is added, resized, and every
// half hour (updatePeriodMillis in app.json, the shortest Android allows). An
// alarm at midnight, added by patches/react-native-android-widget+*.patch,
// turns the countdown over as the day changes with the app closed. The app also redraws it
// whenever the list changes — see WidgetSync.
export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  const { widgetInfo, widgetAction, renderWidget } = props;
  if (widgetInfo.widgetName !== WIDGET_NAME) return;

  switch (widgetAction) {
    case 'WIDGET_ADDED':
    case 'WIDGET_UPDATE':
    case 'WIDGET_RESIZED': {
      const size = { width: widgetInfo.width, height: widgetInfo.height };
      let list: Awaited<ReturnType<typeof loadWidgetData>> = [];
      try {
        list = await loadWidgetData();
      } catch (e) {
        // Drawn empty rather than not at all: an undrawn widget is invisible.
        console.warn('Could not read the widget data', e);
      }
      renderWidget(renderBirthdayWidget(list, size));
      break;
    }
    default:
      // Clicks open the app on their own (OPEN_APP); nothing to do on delete.
      break;
  }
}
