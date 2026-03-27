import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import {
    initialize,
    readRecords,
    requestPermission,
} from 'react-native-health-connect';

export default function HeartbeatScreen() {
    const [heartRate, setHeartRate] = useState<number | null>(null);
    const [isInitialized, setIsInitialized] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let intervalId: ReturnType<typeof setInterval>;

        const setupAndFetch = async () => {
            try {
                setLoading(true);
                // initialize the client
                const initialized = await initialize();
                setIsInitialized(initialized);

                if (!initialized) {
                    setError('Health Connect failed to initialize');
                    setLoading(false);
                    return;
                }

                // request permissions
                await requestPermission([
                    { accessType: 'read', recordType: 'HeartRate' },
                ]);

                // initial fetch
                await fetchHeartRate();

                // set interval to fetch every 10 seconds
                intervalId = setInterval(() => {
                    fetchHeartRate();
                }, 10000);

            } catch (e: any) {
                console.error('Error in Health Connect setup:', e);
                setError(e.message || 'An error occurred during setup.');
            } finally {
                setLoading(false);
            }
        };

        setupAndFetch();

        return () => {
            if (intervalId) clearInterval(intervalId);
        };
    }, []);

    const fetchHeartRate = async () => {
        try {
            const now = new Date();
            // fetch last 10 minutes or so to get latest reading
            const past = new Date(now.getTime() - 10 * 60 * 1000);

            const result = await readRecords('HeartRate', {
                timeRangeFilter: {
                    operator: 'between',
                    startTime: past.toISOString(),
                    endTime: now.toISOString(),
                },
            });

            console.log(result);


            // Getting latest heart rate record
            if (result && result.records && result.records.length > 0) {
                // Sort by endTime descending or just get last
                // HealthConnect HeartRate has 'samples' array
                const latestRecord = result.records[result.records.length - 1];
                if (latestRecord.samples && latestRecord.samples.length > 0) {
                    const latestSample = latestRecord.samples[latestRecord.samples.length - 1];
                    setHeartRate(latestSample.beatsPerMinute);
                }
            } else {
                // Also check if result is an array directly (some versions behave differently)
                const records = Array.isArray(result) ? result : result.records;
                if (records && records.length > 0) {
                    const latestRecord = records[records.length - 1];
                    if (latestRecord.samples && latestRecord.samples.length > 0) {
                        const latestSample = latestRecord.samples[latestRecord.samples.length - 1];
                        setHeartRate(latestSample.beatsPerMinute);
                    }
                }
            }
        } catch (e) {
            console.log('Error fetching heart rate:', e);
            // Fail silently on interval to avoid spamming the UI
        }
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Heart Rate Monitor</Text>

            {loading && <ActivityIndicator size="large" color="#0000ff" />}

            {error && <Text style={styles.errorText}>Error: {error}</Text>}

            {!loading && !error && (
                <View style={styles.dataContainer}>
                    <Text style={styles.label}>Latest Heart Rate</Text>
                    <Text style={styles.value}>
                        {heartRate !== null ? `${heartRate} BPM` : 'No recent data available'}
                    </Text>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 24,
        backgroundColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 32,
    },
    dataContainer: {
        alignItems: 'center',
        padding: 32,
        backgroundColor: '#f5f5f5',
        borderRadius: 16,
        width: '100%',
    },
    label: {
        fontSize: 16,
        color: '#666',
        marginBottom: 8,
    },
    value: {
        fontSize: 48,
        fontWeight: 'bold',
        color: '#E53935',
    },
    errorText: {
        color: 'red',
        marginTop: 16,
        textAlign: 'center',
    },
});
