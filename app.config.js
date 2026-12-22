const iosClientId = process.env.GOOGLE_IOS_CLIENT_ID?.trim();

export default {
  "expo": {
    "name": "AiroPath",
    "slug": "airopath",
    "owner": "theashgens-team",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/images/light-icon.png",
    "scheme": "samfront",
    "userInterfaceStyle": "automatic",
    "newArchEnabled": true,
    "ios": {
      "supportsTablet": true,
      "bundleIdentifier": "com.ashwinsathiya.samfront"
    },
    "android": {
      "adaptiveIcon": {
        "backgroundColor": "#ffffff",
        "foregroundImage": "./assets/images/light-icon.png",
        "monochromeImage": "./assets/images/dark-icon.png"
      },
      "edgeToEdgeEnabled": true,
      "predictiveBackGestureEnabled": false,
      "package": "com.ashwinsathiya.samfront"
    },
    "web": {
      "output": "static",
      "favicon": "./assets/images/favicon.png"
    },
    "plugins": [
      "expo-router",
      ["react-native-maps", {
        androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY,
        iosGoogleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY
      }],
      ...(iosClientId ? [[
        "@react-native-google-signin/google-signin",
        { iosUrlScheme: iosClientId.split(".").reverse().join(".") }
      ]] : []),
      [
        "expo-location",
        {
          "locationWhenInUsePermission": "AiroPath needs your location to set your start point and centre the map."
        }
      ],
      [
        "expo-splash-screen",
        {
          "image": "./assets/images/splash-icon.png",
          "imageWidth": 200,
          "resizeMode": "contain",
          "backgroundColor": "#ffffff",
          "dark": {
            "backgroundColor": "#000000"
          }
        }
      ],

      [
        "expo-build-properties",
        {
          "android": {
            "compileSdkVersion": 36,
            "targetSdkVersion": 35,
            "minSdkVersion": 26
          }
        }
      ]
    ],
    "experiments": {
      "typedRoutes": true,
      "reactCompiler": false
    },
    "extra": {
      "router": {},
      "eas": {
        "projectId": "74c83049-3727-4169-9bdf-9a3acf60bd06"
      },
      googleMapsKey: process.env.GOOGLE_MAPS_API_KEY,
      simulateAqi: process.env.AIROPATH_SHOWCASE === "1",
      waqiToken: process.env.WAQI_TOKEN,
      orsKey: process.env.ORS_KEY,
      googleWebClientId: process.env.GOOGLE_WEB_CLIENT_ID,
      googleIosClientId: iosClientId
    }
  }
}
