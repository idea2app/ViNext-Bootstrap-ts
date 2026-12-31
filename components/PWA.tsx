'use client';

import { Component } from 'react';

export class PWAInstall extends Component {
  componentDidMount() {
    void import('@khmyznikov/pwa-install');

    if (import.meta.env.PROD && 'serviceWorker' in navigator)
      void navigator.serviceWorker.register('/sw.js');
  }

  render() {
    return <pwa-install manifest-url="/manifest.json" />;
  }
}
