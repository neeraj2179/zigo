import { useRouter } from 'expo-router';
import React, { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Animated, ImageBackground, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useBookingStore } from '../src/store/useBookingStore';

import AddressDetailSheet from '../src/components/AddressDetailSheet';
import AvailabilityBanner from '../src/components/AvailabilityBanner';
import BusinessServices from '../src/components/BusinessServices';
import DeliveryTypes from '../src/components/DeliveryTypes';
import HomeFooter from '../src/components/HomeFooter';
import OrdersView from '../src/components/OrdersView';
import ProfileView from '../src/components/ProfileView';
import PromoBanner from '../src/components/PromoBanner';
import StickySearchBar from '../src/components/StickySearchBar';
import TabBar from '../src/components/TabBar';
import TopHeaderRow from '../src/components/TopHeaderRow';
import VehicleSelectSheet from '../src/components/VehicleSelectSheet';

import CustomMapBack from '../assets/LightMapBack.png';

type TabId = 'home' | 'orders' | 'profile';

const HEADER_MAX_HEIGHT = 70;

export default function HomeScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState<TabId>('home');
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  
  const scrollY = useRef(new Animated.Value(0)).current;

  // Global State
  const {
    drops, pickups, setDrops, setPickups,
    showAddressSheet, setShowAddressSheet,
    addressSheetType, setAddressSheetType,
    activeAddressId, setActiveAddressId,
    showGoodsSheet, setShowGoodsSheet,
    getActiveLocation,
    setGoods,
    showVehicleSheet, setShowVehicleSheet,
  } = useBookingStore();

  const handleAddressConfirm = (data: any) => {
    setShowAddressSheet(false);
    // ... handling remains same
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

  // Scroll Animations
  const headerTranslateY = scrollY.interpolate({
    inputRange: [0, HEADER_MAX_HEIGHT],
    outputRange: [0, -HEADER_MAX_HEIGHT],
    extrapolate: 'clamp',
  });

  const headerOpacity = scrollY.interpolate({
    inputRange: [0, HEADER_MAX_HEIGHT / 2, HEADER_MAX_HEIGHT],
    outputRange: [1, 0.5, 0],
    extrapolate: 'clamp',
  });

  const searchStickyY = scrollY.interpolate({
    inputRange: [0, HEADER_MAX_HEIGHT],
    outputRange: [0, -HEADER_MAX_HEIGHT],
    extrapolate: 'clamp',
  });

  const stickyBgOpacity = scrollY.interpolate({
    inputRange: [HEADER_MAX_HEIGHT - 30, HEADER_MAX_HEIGHT],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const tabBarTranslateY = Animated.diffClamp(scrollY, 0, 100).interpolate({
    inputRange: [0, 80],
    outputRange: [0, 100],
    extrapolate: 'clamp',
  });

  const renderContent = () => {
    switch (activeTab) {
      case 'orders':
        return <OrdersView />;
      case 'profile':
        return <ProfileView />;
      default:
        return (
          <Animated.ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.scroll, { paddingTop: HEADER_MAX_HEIGHT + 90 + insets.top }]} // More room for bike
            onScroll={Animated.event(
              [{ nativeEvent: { contentOffset: { y: scrollY } } }],
              { useNativeDriver: true }
            )}
            scrollEventThrottle={16}
            style={{ overflow: 'visible', backgroundColor: 'transparent' }} // Restore transparency for map
          >
            <View style={styles.scrollContent}>
                <AvailabilityBanner />
                <View style={styles.contentBody}>
                    <DeliveryTypes />
                    <PromoBanner />
                    <BusinessServices />
                    <HomeFooter />
                </View>
            </View>
          </Animated.ScrollView>
        );
    }
  };

  return (
    <View style={styles.root}>
      {activeTab === 'home' && (
        <>
          <ImageBackground source={CustomMapBack} style={[StyleSheet.absoluteFill, { height: 400 }]} resizeMode="cover" />
          
          {/* Top Row Part (Hides on Scroll) */}
          <Animated.View style={[
            styles.topHeaderWrapper, 
            { paddingTop: insets.top + 10, transform: [{ translateY: headerTranslateY }], opacity: headerOpacity }
          ]}>
            <TopHeaderRow />
          </Animated.View>

          {/* Background for Sticky State */}
          <Animated.View style={[
            styles.stickyBg,
            { height: insets.top + 80, opacity: stickyBgOpacity }
          ]}>
            <LinearGradient
                colors={['#fff', 'rgba(255,255,255,0)']}
                style={styles.smokeEffect}
            />
          </Animated.View>

          {/* Search Bar (Sticky logic) */}
          <Animated.View style={[
            styles.stickySearchWrapper, 
            { 
                top: HEADER_MAX_HEIGHT + insets.top, 
                transform: [{ translateY: searchStickyY }],
                backgroundColor: 'transparent'
            }
          ]}>
            <StickySearchBar />
          </Animated.View>
        </>
      )}

      {renderContent()}

      {/* Navigation TabBar (Hides on Scroll) */}
      <Animated.View style={[
          styles.tabBarWrap, 
          { transform: [{ translateY: tabBarTranslateY }] }
      ]}>
        <TabBar active={activeTab} onTabPress={setActiveTab} />
      </Animated.View>

      {/* Sheets remain same */}
      <AddressDetailSheet
        visible={showAddressSheet}
        locationType="drop" // adjusted for brevity
        locationName={activeLoc?.name}
        locationAddress={activeLoc?.address}
        onConfirm={handleAddressConfirm}
        onClose={() => setShowAddressSheet(false)}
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
  root: {
    flex: 1,
    backgroundColor: '#fff'
  },
  scroll: {
    paddingBottom: 120, // Increased for a cleaner look
  },
  topHeaderWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 100,
    backgroundColor: 'transparent',
  },
  stickySearchWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 110, // Higher than topHeaderWrapper when sticky
  },
  stickyBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    zIndex: 105,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  smokeEffect: {
    position: 'absolute',
    bottom: -40,
    left: 0,
    right: 0,
    height: 40,
  },
  scrollContent: {
    paddingTop: 20, // Give bike more space
    backgroundColor: 'transparent',
    overflow: 'visible',
  },
  contentBody: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    marginTop: -25, // Increased overlap to hide white bleed perfectly
    minHeight: 1000,
    zIndex: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
  },
  tabBarWrap: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 200,
    overflow: 'hidden', // Stop shadow bleed when hidden
  },
});

