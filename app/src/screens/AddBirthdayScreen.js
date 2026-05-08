import React, { useState } from 'react';
import { View, Text, TextInput, Button, StyleSheet, Alert } from 'react-native';
import { collection, addDoc } from 'firebase/firestore';
import { db, auth } from '../services/firebaseConfig';

export default function AddBirthdayScreen({ navigation }) {
  const [name, setName] = useState('');
  const [date, setDate] = useState('');

  const handleSave = async () => {
    if (!name || !date) {
      Alert.alert('Fout', 'Vul alle velden in.');
      return;
    }

    try {
      if (auth.currentUser) {
        await addDoc(collection(db, `users/${auth.currentUser.uid}/birthdays`), {
          name,
          date,
        });
        navigation.goBack();
      }
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Nieuwe Verjaardag</Text>
      <TextInput
        style={styles.input}
        placeholder="Naam"
        value={name}
        onChangeText={setName}
      />
      <TextInput
        style={styles.input}
        placeholder="Datum (YYYY-MM-DD)"
        value={date}
        onChangeText={setDate}
      />
      <Button title="Opslaan" onPress={handleSave} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 10,
    marginBottom: 20,
    borderRadius: 5,
  },
});
