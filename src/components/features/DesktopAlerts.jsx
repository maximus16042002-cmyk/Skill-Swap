import React, { useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { Switch } from '../ui/primitives';
import { readPreference, writePreference } from '../../utils/preferences';

const supported = () => typeof Notification !== 'undefined';

/** Turns the browser's own pop-up alerts on or off for this device. */
const DesktopAlerts = ({ id = 'desktop-alerts' }) => {
  const toast = useToast();
  const [on, setOn] = useState(() => readPreference('desktopNotifications', false) && supported() && Notification.permission === 'granted');

  const change = async (next) => {
    if (next) {
      if (!supported()) {
        toast.error('This browser can’t show desktop alerts');
        return;
      }
      if (await Notification.requestPermission() !== 'granted') {
        toast.error('Your browser is blocking alerts', { description: 'Allow notifications for this site in your browser’s settings, then try again.' });
        return;
      }
    }
    setOn(next);
    writePreference('desktopNotifications', next);
  };

  return <Switch id={id} checked={on} onChange={change} label="Desktop alerts" description="Get a note on your computer when Skill Swap is open in another tab." />;
};

export default DesktopAlerts;
