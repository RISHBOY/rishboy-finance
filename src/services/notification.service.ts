import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

export const notificationService = {
  supported() {
    return Capacitor.isNativePlatform() || 'Notification' in window;
  },

  async requestPermission() {
    if (Capacitor.isNativePlatform()) {
      const permission = await LocalNotifications.requestPermissions();
      return permission.display === 'granted';
    }
    if (!('Notification' in window)) {
      throw new Error('Notifications are not supported in this browser.');
    }
    if (Notification.permission === 'granted') return true;
    return (await Notification.requestPermission()) === 'granted';
  },

  async show(title: string, body: string) {
    if (Capacitor.isNativePlatform()) {
      const granted = await LocalNotifications.checkPermissions();
      if (granted.display !== 'granted') return false;
      const random = new Uint32Array(1);
      crypto.getRandomValues(random);
      await LocalNotifications.schedule({
        notifications: [{
          id: (random[0] % 2000000000) + 1,
          title,
          body,
          schedule: { at: new Date(Date.now() + 1000) }
        }]
      });
      return true;
    }

    if (!('Notification' in window) || Notification.permission !== 'granted') return false;
    new Notification(title, {
      body,
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png'
    });
    return true;
  }
};
