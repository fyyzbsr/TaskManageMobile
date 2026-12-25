import type { WidgetTaskHandlerProps } from 'react-native-android-widget';
import { getRepository } from '../data/database';
import { syncSurfaces } from './sync';
import { COMPLETE_CLICK, renderTaskWidget } from './TaskWidget';

/** Uygulama kapalıyken de çalışır: widget eklendi, yenilendi ya da dokunuldu. */
export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  if (props.widgetAction === 'WIDGET_DELETED') return;
  const repo = await getRepository();
  if (props.widgetAction === 'WIDGET_CLICK' && props.clickAction === COMPLETE_CLICK) {
    await repo.setDone(Number(props.clickActionData?.id), true);
  }
  props.renderWidget(renderTaskWidget(await repo.listActive()));
  // Kaydırılıp kapatılan ya da yeniden başlatmada silinen bildirim de geri gelir.
  await syncSurfaces();
}
