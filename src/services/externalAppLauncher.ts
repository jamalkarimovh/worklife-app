import type { MouseEvent } from 'react';
import type { Coordinates } from '../core/countryConfig.ts';
import { recordAuditEvent } from '../core/security.ts';
import {
  buildBoltDeepLink,
  buildBoltNativeIntentUri,
  buildUberUniversalLink,
  buildWazeDeepLink,
  buildWazeNativeUri,
  openExternalNavigationLink,
} from './mobilityService.ts';

export type ExternalTransportAppId = 'bolt' | 'uber' | 'waze';

export interface ExternalAppLaunchPayload {
  appId: ExternalTransportAppId;
  displayName: string;
  nativeUri: string;
  webUrl: string;
  packageName: string;
}

export const EXTERNAL_TRANSPORT_APPS: Record<
  ExternalTransportAppId,
  { name: string; packageName: string; supportsPickupAndDropoff: boolean }
> = {
  bolt: {
    name: 'Bolt',
    packageName: 'ee.mtakso.client',
    supportsPickupAndDropoff: true,
  },
  uber: {
    name: 'Uber',
    packageName: 'com.ubercab',
    supportsPickupAndDropoff: true,
  },
  waze: {
    name: 'Waze',
    packageName: 'com.waze',
    supportsPickupAndDropoff: false,
  },
};

export function buildExternalAppLaunchPayload(
  appId: ExternalTransportAppId,
  origin: Coordinates,
  destination: Coordinates,
  label = 'WorkLife ünvanı'
): ExternalAppLaunchPayload {
  const meta = EXTERNAL_TRANSPORT_APPS[appId];
  if (appId === 'bolt') {
    return {
      appId,
      displayName: meta.name,
      packageName: meta.packageName,
      nativeUri: buildBoltNativeIntentUri(origin, destination, label),
      webUrl: buildBoltDeepLink(origin, destination, label),
    };
  }
  if (appId === 'uber') {
    const encodedLabel = encodeURIComponent(label);
    return {
      appId,
      displayName: meta.name,
      packageName: meta.packageName,
      nativeUri: `uber://?action=setPickup&pickup[latitude]=${origin.lat.toFixed(5)}&pickup[longitude]=${origin.lng.toFixed(5)}&dropoff[latitude]=${destination.lat.toFixed(5)}&dropoff[longitude]=${destination.lng.toFixed(5)}&dropoff[nickname]=${encodedLabel}&dropoff[formatted_address]=${encodedLabel}`,
      webUrl: buildUberUniversalLink(origin, destination, label),
    };
  }
  return {
    appId: 'waze',
    displayName: meta.name,
    packageName: meta.packageName,
    nativeUri: buildWazeNativeUri(destination),
    webUrl: buildWazeDeepLink(destination),
  };
}

export function launchExternalTransportApp(
  e: MouseEvent<HTMLAnchorElement>,
  payload: ExternalAppLaunchPayload,
  actorUid = 'anonymous'
): void {
  recordAuditEvent({
    actorUid,
    action: 'EXTERNAL_APP_LAUNCHED',
    targetId: payload.appId,
    entityType: 'external_app',
    severity: 'info',
    source: 'worklife',
    summary: `External app launch requested: ${payload.displayName} (${payload.packageName})`,
  });
  openExternalNavigationLink(e, payload.nativeUri, payload.webUrl);
}
