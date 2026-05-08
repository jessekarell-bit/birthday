import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, Button, StyleSheet, TouchableOpacity } from 'react-native';
import { collection, query, onSnapshot, orderBy } from 'firebase/firestore';
import { db, auth } from '../services/firebaseConfig';

export default function DashboardScreen({ navigation }) {
  const [birthdays, setBirthdays] = useState([]);

  useEffect(() => {
    if (!auth.currentUser) return;

    const q = query(collection(db, `users/${auth.currentUser.uid}/birthdays`), orderBy('date'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setBirthdays(data);
    });
    return () => unsubscribe();
  }, []);

  const renderItem = ({ item }) => (
    <View style={styles.item}>
      <View>
        <Text style={styles.name}>{item.name}</Text>
        <Text>{item.date}</Text>
      </View>
      <Button
        title="Genereer Bericht"
        onPress={() => navigation.navigate('AIGenerator', { birthdayId: item.id, name: item.name })}
      />
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Komende Verjaardagen</Text>
      <FlatList
        data={birthdays}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        ListEmptyComponent={<Text>Je hebt nog geen verjaardagen toegevoegd.</Text>}
      />
      <View style={{ marginTop: 20 }}>
        <Button
          title="Verjaardag Toevoegen"
          onPress={() => navigation.navigate('AddBirthday')}
        />
      </View>
      <View style={{ marginTop: 10 }}>
        <Button
          title="Uitloggen"
          onPress={() => {
            auth.signOut();
            navigation.replace('Login');
          }}
          color="red"
        />
      </View>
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
  item: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#ccc',
  },
  name: {
    fontSize: 18,
    fontWeight: 'bold',
  },
});
