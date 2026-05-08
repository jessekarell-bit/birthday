import React, { useState } from 'react';
import { View, Text, TextInput, Button, StyleSheet, ActivityIndicator, ScrollView, Alert } from 'react-native';
import axios from 'axios';
import { auth } from '../services/firebaseConfig';

export default function AIGeneratorScreen({ route, navigation }) {
  const { name } = route.params || { name: 'een vriend' };
  const [keywords, setKeywords] = useState('');
  const [generatedMessage, setGeneratedMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const generateMessage = async () => {
    if (!keywords.trim()) {
      Alert.alert('Fout', 'Vul alstublieft wat steekwoorden in.');
      return;
    }

    setLoading(true);
    setGeneratedMessage('');

    try {
      // In a real deployed app, the Cloud Function URL goes here
      const cloudFunctionUrl = process.env.EXPO_PUBLIC_CLOUD_FUNCTION_URL || 'https://us-central1-YOUR_PROJECT_ID.cloudfunctions.net/generateMessage';

      // We pass the auth token to ensure only authenticated users can use the API
      const token = await auth.currentUser?.getIdToken();

      if (!token) {
        throw new Error('Je bent niet ingelogd.');
      }

      const response = await axios.post(cloudFunctionUrl, {
        name,
        keywords
      }, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (response.data && response.data.message) {
         setGeneratedMessage(response.data.message);
      } else {
         throw new Error('Geen bericht ontvangen.');
      }

    } catch (error) {
      console.log('Error generating message', error);
      Alert.alert('Fout', 'Er is helaas iets misgegaan bij het genereren van het bericht.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Bericht voor {name}</Text>
      <Text style={styles.subtitle}>Geef een paar steekwoorden op (bijv. grappig, gezondheid, biertje):</Text>
      <TextInput
        style={styles.input}
        placeholder="Steekwoorden..."
        value={keywords}
        onChangeText={setKeywords}
        multiline
      />
      <View style={{ marginBottom: 20 }}>
        <Button title="Genereer Authentiek Bericht" onPress={generateMessage} disabled={loading} />
      </View>

      {loading && <ActivityIndicator size="large" color="#0000ff" />}

      {generatedMessage !== '' && !loading && (
        <View style={styles.resultContainer}>
          <Text style={styles.resultTitle}>Jouw Bericht:</Text>
          <Text style={styles.resultText}>{generatedMessage}</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 10,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 10,
    marginBottom: 20,
    borderRadius: 5,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  resultContainer: {
    marginTop: 20,
    padding: 15,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
  },
  resultTitle: {
    fontWeight: 'bold',
    marginBottom: 10,
  },
  resultText: {
    fontSize: 16,
    fontStyle: 'italic',
  },
});
