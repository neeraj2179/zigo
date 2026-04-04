import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';

import { Colors } from '../src/constants/Colors';
import { useBookingStore } from '../src/store/useBookingStore';

import AddressDetailSheet from '../src/components/AddressDetailSheet';
import BusinessServices from '../src/components/BusinessServices';
import DeliveryTypes from '../src/components/DeliveryTypes';
import GoodsDetailSheet from '../src/components/GoodsDetailSheet';
import HomeHeader from '../src/components/HomeHeader';
import OrdersView from '../src/components/OrdersView';
import ProfileView from '../src/components/ProfileView';
import PromoBanner from '../src/components/PromoBanner';
import TabBar from '../src/components/TabBar';
import VehicleSelectSheet from '../src/components/VehicleSelectSheet';

type TabId = 'home' | 'orders' | 'profile';

export default function HomeScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const { t } = useTranslation();

  // Global State
  const {
    drops, pickups, setDrops, setPickups,
    showAddressSheet, setShowAddressSheet,
    addressSheetType, setAddressSheetType,
    activeAddressId, setActiveAddressId,
    showGoodsSheet, setShowGoodsSheet,
    showVehicleSheet, setShowVehicleSheet,
    getActiveLocation,
    setGoods
  } = useBookingStore();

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
    const vehicleName = t(vehicle.id === '1' ? 'twoWheeler' : vehicle.id === '2' ? 'scooter' : vehicle.id === '3' ? 'mini3W' : vehicle.id === '4' ? 'eLoader' : vehicle.id === '5' ? 'tataAce' : vehicle.id === '6' ? 'truck10ft' : 'truck14ft');
    Alert.alert(t('bookingProcessed'), `${t('vehicle')}: ${vehicleName} ${t('at')} ${vehicle.price}`);
  };

  const activeLoc = getActiveLocation();

  const renderContent = () => {
    switch (activeTab) {
      case 'orders':
        return <OrdersView />;
      case 'profile':
        return <ProfileView />;
      default:
        return (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scroll}
          >
            <View style={styles.mainWrapper}>
              <HomeHeader />
              <View style={styles.contentBody}>
                <DeliveryTypes />
              </View>
              <View style={styles.contentSurface}>
                <PromoBanner />
                <BusinessServices />
              </View>
            </View>
          </ScrollView>
        );
    }
  };

  return (
    <View style={styles.root}>
      {renderContent()}

      {/* Navigation TabBar */}
      <View style={styles.tabBarWrap}>
        <TabBar active={activeTab} onTabPress={setActiveTab} />
      </View>

      {/* Overlays */}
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
  mainWrapper: {
    backgroundColor: '#fff',
  },
  root: {
    flex: 1,
    backgroundColor: '#F8F9FA'
  },
  scroll: {
    paddingBottom: 100
  },
  contentSurface: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 35,
    borderTopRightRadius: 35,
    paddingTop: 10,
    minHeight: 600,
  },
  tabBarWrap: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  contentBody: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    marginTop: -30,
    paddingTop: 20,
    zIndex: 5,
  },
});

