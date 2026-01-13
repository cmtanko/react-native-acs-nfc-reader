import { NativeModules, NativeEventEmitter, PermissionsAndroid, Platform } from 'react-native';

const { RNACSBluetooth } = NativeModules;

if (!RNACSBluetooth) {
  throw new Error('RNACSBluetooth native module is not available. Make sure the library is linked correctly.');
}

const eventEmitter = new NativeEventEmitter(RNACSBluetooth);

/**
 * Bluetooth Adapter for backward compatibility with react-native-acs-bluetooth
 * This provides the exact same API as the original module
 */
class BluetoothAdapter {
  constructor() {
    this._listeners = [];
  }

  /**
   * Request necessary permissions for BLE operations
   * @returns {Promise<boolean>}
   */
  async requestPermissions() {
    if (Platform.OS === 'android') {
      try {
        const androidVersion = Platform.Version;
        const isAndroid12Plus = androidVersion >= 31; // Android 12 is API 31

        console.log(`[BluetoothAdapter] Android version: ${androidVersion}, isAndroid12+: ${isAndroid12Plus}`);

        if (isAndroid12Plus && PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN) {
          // Android 12+ permissions - check if constants exist
          const permissionsToRequest = [];

          if (PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN) {
            permissionsToRequest.push(PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN);
          }
          if (PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT) {
            permissionsToRequest.push(PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT);
          }
          permissionsToRequest.push(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);

          const granted = await PermissionsAndroid.requestMultiple(permissionsToRequest);

          const allGranted = Object.values(granted).every(
            result => result === PermissionsAndroid.RESULTS.GRANTED
          );

          console.log(`[BluetoothAdapter] Android 12+ permissions granted: ${allGranted}`);
          return allGranted;
        } else {
          // Android < 12 permissions - just need location
          const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
          );

          const allGranted = granted === PermissionsAndroid.RESULTS.GRANTED;
          console.log(`[BluetoothAdapter] Android < 12 location permission granted: ${allGranted}`);
          return allGranted;
        }
      } catch (err) {
        console.warn('[BluetoothAdapter] Error requesting permissions:', err);
        return false;
      }
    }

    return true;
  }

  /**
   * Check if necessary permissions are granted
   * @returns {Promise<boolean>}
   */
  async hasPermissions() {
    if (Platform.OS === 'android') {
      try {
        const androidVersion = Platform.Version;
        const isAndroid12Plus = androidVersion >= 31;

        console.log(`[BluetoothAdapter] Checking permissions for Android ${androidVersion}`);

        if (isAndroid12Plus && PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN) {
          // Android 12+ permissions - check if constants exist
          const checks = [];

          if (PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN) {
            checks.push(PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN));
          }
          if (PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT) {
            checks.push(PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT));
          }
          checks.push(PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION));

          const results = await Promise.all(checks);
          const allGranted = results.every(result => result === true);

          console.log(`[BluetoothAdapter] Android 12+ permissions: ${allGranted}`);
          return allGranted;
        } else {
          // Android < 12 permissions - just need location
          const hasLocation = await PermissionsAndroid.check(
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
          );

          console.log(`[BluetoothAdapter] Android < 12 location permission: ${hasLocation}`);
          return hasLocation;
        }
      } catch (err) {
        console.warn('[BluetoothAdapter] Error checking permissions:', err);
        return false;
      }
    }

    return true;
  }

  /**
   * Start scanning for BLE devices
   * @returns {Promise<void>}
   */
  startScanningForDevices() {
    console.log('[BluetoothAdapter] Calling native startScanningForDevices()');
    return RNACSBluetooth.startScanningForDevices()
      .then(() => {
        console.log('[BluetoothAdapter] Native scan started successfully');
      })
      .catch((error) => {
        console.error('[BluetoothAdapter] Native scan failed:', error);
        throw error;
      });
  }

  /**
   * Stop scanning for BLE devices
   * @returns {Promise<void>}
   */
  stopScanningForDevices() {
    return RNACSBluetooth.stopScanningForDevices();
  }

  /**
   * Connect to an ACS Bluetooth card reader
   * @param {string} address - MAC address of the device
   * @returns {Promise<boolean>}
   */
  connect(address) {
    return RNACSBluetooth.connect(address);
  }

  /**
   * Disconnect from the current reader
   * @returns {Promise<void>}
   */
  disconnect() {
    return RNACSBluetooth.disconnect();
  }

  /**
   * Make the reader beep
   * @returns {Promise<void>}
   */
  beep() {
    return RNACSBluetooth.beep();
  }

  /**
   * Authenticate with the reader using master key
   * @returns {Promise<void>}
   */
  authenticate() {
    return RNACSBluetooth.authenticate();
  }

  /**
   * Start auto-polling for cards
   * @returns {Promise<void>}
   */
  startPolling() {
    return RNACSBluetooth.startPolling();
  }

  /**
   * Stop auto-polling for cards
   * @returns {Promise<void>}
   */
  stopPolling() {
    return RNACSBluetooth.stopPolling();
  }

  /**
   * Disable sleep mode on the reader
   * @returns {Promise<void>}
   */
  disableSleep() {
    return RNACSBluetooth.disableSleep();
  }

  /**
   * Request card UID from reader
   * @returns {Promise<void>}
   */
  requestUid() {
    return RNACSBluetooth.requestUid();
  }

  /**
   * Subscribe to scanning status changes
   * @param {function} callback
   * @returns {function} Unsubscribe function
   */
  onScanningStatusChange(callback) {
    const subscription = eventEmitter.addListener('onScanningStatusChange', callback);
    this._listeners.push(subscription);
    return () => subscription.remove();
  }

  /**
   * Subscribe to scan results
   * @param {function} callback
   * @returns {function} Unsubscribe function
   */
  onDevicesDiscovered(callback) {
    const subscription = eventEmitter.addListener('onDevicesDiscovered', callback);
    this._listeners.push(subscription);
    return () => subscription.remove();
  }

  /**
   * Subscribe to reader connection status changes
   * @param {function} callback
   * @returns {function} Unsubscribe function
   */
  onConnectionStatusChange(callback) {
    const subscription = eventEmitter.addListener('onConnectionStatusChange', callback);
    this._listeners.push(subscription);
    return () => subscription.remove();
  }

  /**
   * Subscribe to card UID updates
   * @param {function} callback - Called with UID string
   * @returns {function} Unsubscribe function
   */
  onCardDetected(callback) {
    const subscription = eventEmitter.addListener('onCardDetected', callback);
    this._listeners.push(subscription);
    return () => subscription.remove();
  }

  /**
   * Remove all event listeners
   */
  removeAllListeners() {
    this._listeners.forEach(listener => listener.remove());
    this._listeners = [];
  }
}

// Export singleton instance for backward compatibility
export default new BluetoothAdapter();
