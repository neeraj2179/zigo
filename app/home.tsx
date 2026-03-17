import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { Colors, Spacing } from '../src/constants/Colors';
import { useBookingStore } from '../src/store/useBookingStore';

import AddOnServices from '../src/components/AddOnsBlock';
import AddressDetailSheet from '../src/components/AddressDetailSheet';
import GoodsDetailSheet from '../src/components/GoodsDetailSheet';
import HomeHeader from '../src/components/HomeHeader';
import TabBar from '../src/components/TabBar';
import VehicleSelectSheet from '../src/components/VehicleSelectSheet';

type TabId = 'home' | 'orders' | 'profile';

export default function HomeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [activeTab, setActiveTab] = useState<TabId>('home');

  // Global State
  const {
    drops, pickups, setDrops, setPickups,
    showAddressSheet, setShowAddressSheet,
    addressSheetType, setAddressSheetType,
    activeAddressId, setActiveAddressId,
    showGoodsSheet, setShowGoodsSheet,
    showVehicleSheet, setShowVehicleSheet,
    addDrop, addPickup, getActiveLocation,
    setGoods
  } = useBookingStore();

  // Handle incoming map search results via params
  useEffect(() => {
    const { dropName, dropAddress, pickupName, pickupAddress, id, type } = params;

    if (type === 'drop' && dropName && dropAddress && typeof dropName === 'string') {
      setDrops(prev => prev.map(d => d.id === id ? { ...d, location: { name: dropName, address: dropAddress as string } } : d));
      setAddressSheetType('drop');
      setActiveAddressId(id as string);
      setTimeout(() => setShowAddressSheet(true), 100);
      router.setParams({ dropName: undefined, dropAddress: undefined, id: undefined, type: undefined });
    }

    if (type === 'pickup' && pickupName && pickupAddress && typeof pickupName === 'string') {
      setPickups(prev => prev.map(p => p.id === id ? { ...p, location: { name: pickupName, address: pickupAddress as string } } : p));
      setAddressSheetType('pickup');
      setActiveAddressId(id as string);
      setTimeout(() => setShowAddressSheet(true), 100);
      router.setParams({ pickupName: undefined, pickupAddress: undefined, id: undefined, type: undefined });
    }
  }, [params.dropName, params.pickupName, params.id, params.type, params, router, setActiveAddressId, setAddressSheetType, setDrops, setPickups, setShowAddressSheet]);

  // Auto-trigger Address Detail Sheet for locations that need info
  useEffect(() => {
    if (activeTab !== 'home') return;

    // Check pickups first
    const pendingPickup = pickups.find(p => p.location && !p.details);
    if (pendingPickup) {
      setAddressSheetType('pickup');
      setActiveAddressId(pendingPickup.id);
      setTimeout(() => setShowAddressSheet(true), 300);
      return;
    }

    // Then drops
    const pendingDrop = drops.find(d => d.location && !d.details);
    if (pendingDrop) {
      setAddressSheetType('drop');
      setActiveAddressId(pendingDrop.id);
      setTimeout(() => setShowAddressSheet(true), 300);
    }
  }, [pickups, drops, activeTab, setActiveAddressId, setAddressSheetType, setShowAddressSheet]);

  const handleAddressConfirm = (data: any) => {
    setShowAddressSheet(false);

    if (addressSheetType === 'drop') {
      setDrops(prev => prev.map(d => d.id === activeAddressId ? { ...d, details: data } : d));
    } else {
      setPickups(prev => prev.map(p => p.id === activeAddressId ? { ...p, details: data } : p));
    }
  };

  const handleGoodsConfirm = (data: any) => {
    setShowGoodsSheet(false);
    setGoods(data);
    setTimeout(() => router.push('/select-vehicle'), 300);
  };

  const handleBookVehicle = (vehicle: any) => {
    setShowVehicleSheet(false);
    Alert.alert('Booking Processed', `Vehicle: ${vehicle.name} at ${vehicle.price}`);
  };

  const bothSet = drops.every(d => d.location && d.details) && pickups.every(p => p.location && p.details);
  const firstDropSet = !!(drops[0].location && drops[0].details);
  const activeLoc = getActiveLocation();

  return (
    <View style={styles.root}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <HomeHeader />

        <View style={styles.contentSurface}>
          {/* We keep empty locationSection for spacing or future specific home content */}
          <View style={styles.locationSection} />

          <AddOnServices />
        </View>
      </ScrollView>

      {/* Action Footer */}
      {(bothSet || (pickups.some(p => p.location) && drops.some(d => d.location))) && !showAddressSheet && (
        <View style={styles.footer}>
          {!bothSet ? (
            <View style={styles.infoBox}>
              <Ionicons name="information-circle-outline" size={16} color="#6B7280" />
              <Text style={styles.infoText}>Complete address details to proceed</Text>
            </View>
          ) : (
            <TouchableOpacity style={styles.btn} onPress={() => setShowGoodsSheet(true)}>
              <Text style={styles.btnText}>Proceed to Goods Selection</Text>
              <Ionicons name="arrow-forward" size={18} color="#fff" style={{ marginLeft: 8 }} />
            </TouchableOpacity>
          )}
        </View>
      )}

      {activeTab === 'home' && !bothSet && <TabBar active={activeTab} onTabPress={setActiveTab} />}

      <AddressDetailSheet
        visible={showAddressSheet}
        locationType={addressSheetType}
        locationName={activeLoc?.name}
        locationAddress={activeLoc?.address}
        onConfirm={handleAddressConfirm}
        onClose={() => setShowAddressSheet(false)}
      />

      <GoodsDetailSheet
        visible={showGoodsSheet}
        pickups={pickups.filter(p => p.location !== null)}
        drops={drops.filter(d => d.location !== null)}
        onConfirm={handleGoodsConfirm}
        onClose={() => setShowGoodsSheet(false)}
      />

      {showVehicleSheet && (
        <VehicleSelectSheet
          visible={showVehicleSheet}
          onBook={handleBookVehicle}
          onClose={() => setShowVehicleSheet(false)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingBottom: 100 },
  contentSurface: {
    backgroundColor: Colors.background,
    borderTopLeftRadius: 35,
    borderTopRightRadius: 35,
    marginTop: -45,
    paddingTop: 0,
    zIndex: 10,
    minHeight: 500,
  },
  locationSection: {
    paddingHorizontal: 20,
    paddingTop: 55,
  },
  routeTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  routeTriggerLeft: {
    alignItems: 'center',
    marginRight: 15,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  line: {
    width: 2,
    height: 15,
    backgroundColor: '#E5E7EB',
    marginVertical: 4,
  },
  routeTriggerRight: {
    flex: 1,
  },
  triggerLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: '#111827',
  },
  triggerSub: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  footer: {
    padding: Spacing.l,
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6'
  },
  btn: {
    backgroundColor: Colors.primary,
    padding: Spacing.l,
    borderRadius: 12,
    alignItems: 'center'
  },
  btnText: {
    color: Colors.background,
    fontSize: 16,
    fontWeight: '900'
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F3F4FB',
    gap: 8,
  },
  infoText: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '600',
  },
});
