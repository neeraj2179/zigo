import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Animated, ImageBackground, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';

import { useBookingStore } from '../src/store/useBookingStore';
import { customerApi } from '../src/services/customerApi';
import { bookingApi } from '../src/services/bookingApi';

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

  // Vehicle categories from API
  const [vehicleCategories, setVehicleCategories] = useState<any[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [serviceAvailable, setServiceAvailable] = useState<boolean | null>(null); // null = unknown yet
  const [checkingLocation, setCheckingLocation] = useState(false);
  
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
    clusterId, setClusterInfo,
  } = useBookingStore();

  // ── On mount: resolve cluster from GPS, then load vehicle categories ──────
  useEffect(() => {
    const resolveLocationAndCategories = async () => {
      try {
        // 1. Get GPS permission + coords
        const { status } = await Location.getForegroundPermissionsAsync();
        let finalStatus = status;
        if (status !== 'granted') {
          const { status: req } = await Location.requestForegroundPermissionsAsync();
          finalStatus = req;
        }
        
        let latitude = 30.7046; // Default Mohali/Chandigarh
        let longitude = 76.7179;

        if (finalStatus === 'granted') {
            try {
                const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
                latitude = pos.coords.latitude;
                longitude = pos.coords.longitude;
            } catch (posErr) {
                console.warn('Error fetching default location:', posErr);
            }
        }

        // 2. Call services/available → get clusterId + city info
        setLoadingCategories(true);
        const serviceRes = await customerApi.getAvailableServices(latitude, longitude);
        if (!serviceRes?.clusterId) {
          console.log('[Home] No cluster found for this location — service not available');
          setServiceAvailable(false);
          return;
        }

        setClusterInfo({
          clusterId: serviceRes.clusterId,
          clusterName: serviceRes.clusterName || '',
          zoneName: serviceRes.zoneName || '',
          cityName: serviceRes.cityName || '',
          stateName: serviceRes.stateName || '',
        });

        // 3. Call vehicle-categories with the resolved clusterId
        const cats = await bookingApi.getVehicleCategories(serviceRes.clusterId);
        console.log('[Home] Raw vehicle-categories response:', JSON.stringify(cats));
        console.log('[Home] cats type:', typeof cats, 'isArray:', Array.isArray(cats));

        // Handle both array response and potential wrapped response
        let categoryList: any[] = [];
        if (Array.isArray(cats)) {
          categoryList = cats;
        } else if (cats && typeof cats === 'object') {
          // Some APIs wrap in { categories: [...] } or { data: [...] }
          const anyRes = cats as any;
          categoryList = anyRes.categories || anyRes.data || anyRes.items || [];
        }

        console.log('[Home] Final categoryList:', categoryList.length, 'items');
        if (categoryList.length > 0) {
          setVehicleCategories(categoryList);
          setServiceAvailable(true);
        } else {
          console.log('[Home] No vehicle categories returned — marking service unavailable');
          setServiceAvailable(false);
        }
      } catch (err) {
        console.log('[Home] Error resolving location/categories:', err);
        setServiceAvailable(false);
      } finally {
        setLoadingCategories(false);
      }
    };

    resolveLocationAndCategories();
  }, []);

  const handleAddressConfirm = (data: any) => {
    setShowAddressSheet(false);
  };

  // ── Re-check availability with a manually entered location ───────────────
  const handleCheckLocation = async (lat: number, lng: number, name: string) => {
    try {
      setCheckingLocation(true);
      // Reset categories while we check
      setVehicleCategories([]);
      const serviceRes = await customerApi.getAvailableServices(lat, lng);
      if (!serviceRes?.clusterId) {
        setServiceAvailable(false);
        return;
      }
      // Store the new cluster info
      setClusterInfo({
        clusterId: serviceRes.clusterId,
        clusterName: serviceRes.clusterName || '',
        zoneName: serviceRes.zoneName || '',
        cityName: serviceRes.cityName || name,
        stateName: serviceRes.stateName || '',
      });
      // Fetch categories for the new cluster
      const cats = await bookingApi.getVehicleCategories(serviceRes.clusterId);
      let categoryList: any[] = [];
      if (Array.isArray(cats)) {
        categoryList = cats;
      } else if (cats && typeof cats === 'object') {
        const anyRes = cats as any;
        categoryList = anyRes.categories || anyRes.data || anyRes.items || [];
      }
      if (categoryList.length > 0) {
        setVehicleCategories(categoryList);
        setServiceAvailable(true);
      } else {
        setServiceAvailable(false);
      }
    } catch (err) {
      console.log('[Home] Error checking manual location:', err);
      setServiceAvailable(false);
    } finally {
      setCheckingLocation(false);
    }
  };

  const handleGoodsConfirm = (data: any) => {
    setShowGoodsSheet(false);
    setGoods(data);
    setTimeout(() => router.push('/select-vehicle'), 300);
  };

  const handleBookVehicle = (vehicle: any) => {
    setShowVehicleSheet(false);
    Alert.alert(t('bookingProcessed'), `${t('vehicle')}: ${vehicle.name}`);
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
            contentContainerStyle={[styles.scroll, { paddingTop: HEADER_MAX_HEIGHT + 75 + insets.top }]}
            onScroll={Animated.event(
              [{ nativeEvent: { contentOffset: { y: scrollY } } }],
              { useNativeDriver: true }
            )}
            scrollEventThrottle={16}
            style={{ overflow: 'visible', backgroundColor: 'transparent' }}
          >
            <View style={styles.scrollContent}>
                <View style={{ marginTop: -10 }}>
                    <AvailabilityBanner />
                </View>
                <View style={styles.contentBody}>
                    {/* Pass real API categories + loading state + service availability to DeliveryTypes */}
                    <DeliveryTypes
                      categories={vehicleCategories}
                      loading={loadingCategories}
                      serviceAvailable={serviceAvailable}
                      onCheckLocation={handleCheckLocation}
                      checkingLocation={checkingLocation}
                    />
                    <PromoBanner />
                    {/* <BusinessServices /> */}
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
          <ImageBackground
            source={CustomMapBack}
            style={[StyleSheet.absoluteFill, { height: 320, top: -20, backgroundColor: '#f8f9fa' }]}
            resizeMode="cover"
          />

          {/* Top Row Part (Hides on Scroll) */}
          <Animated.View style={[
            styles.topHeaderWrapper,
            { paddingTop: insets.top + 5, transform: [{ translateY: headerTranslateY }], opacity: headerOpacity }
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

      {/* Sheets */}
      <AddressDetailSheet
        visible={showAddressSheet}
        locationType="drop"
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
    // paddingBottom: 120,
  },
  topHeaderWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 120,
    backgroundColor: 'transparent',
  },
  stickySearchWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 110,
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
    paddingTop: 20,
    backgroundColor: 'transparent',
    overflow: 'visible',
  },
  contentBody: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    marginTop: -25,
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
    overflow: 'hidden',
  },
});
