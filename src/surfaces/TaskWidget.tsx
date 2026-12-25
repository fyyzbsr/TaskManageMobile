import React from 'react';
import { FlexWidget, ListWidget, TextWidget } from 'react-native-android-widget';
import { priorityOf, type Task } from '../data/types';

export const WIDGET_NAME = 'GorevListesi';
export const COMPLETE_CLICK = 'COMPLETE';
export const NEW_TASK_URI = 'gorevvakti://yeni';

type Hex = `#${string}`;
interface Palette { background: Hex; header: Hex; text: Hex; muted: Hex }
const LIGHT: Palette = { background: '#FFFFFF', header: '#0F766E', text: '#17212B', muted: '#66727E' };
const DARK: Palette = { background: '#182029', header: '#115E59', text: '#EEF2F5', muted: '#9AA6B2' };

function Widget({ tasks, colors }: { tasks: Task[]; colors: Palette }) {
  return (
    <FlexWidget
      style={{ height: 'match_parent', width: 'match_parent', backgroundColor: colors.background, borderRadius: 20 }}
    >
      <FlexWidget
        style={{
          width: 'match_parent',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: colors.header,
          paddingLeft: 14,
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
        }}
      >
        <TextWidget
          clickAction="OPEN_APP"
          text={`Görev Vakti · ${tasks.length}`}
          style={{ color: '#FFFFFF', fontSize: 14, fontWeight: 'bold' }}
        />
        <TextWidget
          clickAction="OPEN_URI"
          clickActionData={{ uri: NEW_TASK_URI }}
          accessibilityLabel="Yeni görev ekle"
          text="+"
          style={{ color: '#FFFFFF', fontSize: 22, paddingHorizontal: 16, paddingVertical: 4 }}
        />
      </FlexWidget>
      {tasks.length === 0 ? (
        <FlexWidget
          clickAction="OPEN_APP"
          style={{ height: 'match_parent', width: 'match_parent', alignItems: 'center', justifyContent: 'center' }}
        >
          <TextWidget text="Bekleyen görev yok 🎉" style={{ color: colors.muted, fontSize: 13 }} />
        </FlexWidget>
      ) : (
        <ListWidget>
          {tasks.slice(0, 30).map((task) => (
            <FlexWidget
              key={task.id}
              style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center', paddingRight: 12 }}
            >
              <TextWidget
                clickAction={COMPLETE_CLICK}
                clickActionData={{ id: task.id }}
                accessibilityLabel={`${task.title} görevini tamamla`}
                text="○"
                style={{ color: priorityOf(task.priority).color, fontSize: 22, paddingHorizontal: 14, paddingVertical: 6 }}
              />
              <FlexWidget clickAction="OPEN_APP" style={{ flex: 1 }}>
                <TextWidget text={task.title} maxLines={1} truncate="END" style={{ color: colors.text, fontSize: 14 }} />
              </FlexWidget>
            </FlexWidget>
          ))}
        </ListWidget>
      )}
    </FlexWidget>
  );
}

export const renderTaskWidget = (tasks: Task[]) => ({
  light: <Widget tasks={tasks} colors={LIGHT} />,
  dark: <Widget tasks={tasks} colors={DARK} />,
});
