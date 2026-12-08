import React, { useRef, useState, type ReactNode } from 'react';
import { Alert, Image, Linking, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CameraView, useCameraPermissions, type CameraType } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import Button from './Button';
import { Loading } from './Feedback';
import { useThemed } from '../theme/ThemeContext';
import type { ThemeColors } from '../theme/colors';

interface CameraCaptureProps {
  visible: boolean;
  onClose: () => void;
  onCapture: (uri: string) => void;
}

// Captura de foto com a câmera do dispositivo (expo-camera)
export default function CameraCapture({ visible, onClose, onCapture }: CameraCaptureProps) {
  const { colors, styles } = useThemed(createStyles);
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [facing, setFacing] = useState<CameraType>('back');
  const [preview, setPreview] = useState<string | null>(null);
  const [taking, setTaking] = useState(false);

  async function takePicture() {
    if (!cameraRef.current || taking) return;
    setTaking(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.6 });
      if (photo) setPreview(photo.uri);
    } catch {
      Alert.alert('Erro', 'Não foi possível tirar a foto. Tente novamente.');
    } finally {
      setTaking(false);
    }
  }

  function handleClose() {
    setPreview(null);
    onClose();
  }

  function confirmPhoto() {
    if (preview) onCapture(preview);
    setPreview(null);
  }

  let content: ReactNode;
  if (!permission) {
    content = <Loading message="Verificando permissão da câmera..." />;
  } else if (!permission.granted) {
    content = (
      <View style={styles.permission}>
        <Ionicons name="camera-outline" size={56} color={colors.primary} />
        <Text style={styles.permissionText}>
          Precisamos de acesso à câmera para fotografar a hospedagem.
        </Text>
        <Button
          title={permission.canAskAgain ? 'Permitir câmera' : 'Abrir configurações'}
          onPress={() => (permission.canAskAgain ? requestPermission() : Linking.openSettings())}
          style={styles.fullWidth}
        />
        <Button title="Cancelar" variant="secondary" onPress={handleClose} style={styles.fullWidth} />
      </View>
    );
  } else if (preview) {
    content = (
      <View style={styles.dark}>
        <Image source={{ uri: preview }} style={styles.flex} resizeMode="contain" />
        <View style={styles.previewActions}>
          <Button title="Tirar outra" variant="secondary" onPress={() => setPreview(null)} style={styles.half} />
          <Button title="Usar foto" onPress={confirmPhoto} style={styles.half} />
        </View>
      </View>
    );
  } else {
    content = (
      <View style={styles.dark}>
        <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing={facing} />
        <View style={styles.controls}>
          <TouchableOpacity onPress={handleClose} style={styles.iconButton}>
            <Ionicons name="close" size={30} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity onPress={takePicture} style={styles.shutter} disabled={taking} />
          <TouchableOpacity
            onPress={() => setFacing((f) => (f === 'back' ? 'front' : 'back'))}
            style={styles.iconButton}
          >
            <Ionicons name="camera-reverse-outline" size={30} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={handleClose}>
      {content}
    </Modal>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    dark: { flex: 1, backgroundColor: '#000' },
    permission: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
    permissionText: { textAlign: 'center', fontSize: 16, color: colors.text, marginVertical: 16 },
    fullWidth: { alignSelf: 'stretch' },
    controls: {
      position: 'absolute',
      bottom: 40,
      left: 0,
      right: 0,
      flexDirection: 'row',
      justifyContent: 'space-around',
      alignItems: 'center',
    },
    iconButton: { padding: 12 },
    shutter: {
      width: 74,
      height: 74,
      borderRadius: 37,
      backgroundColor: '#fff',
      borderWidth: 5,
      borderColor: '#ccc',
    },
    previewActions: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      padding: 16,
      backgroundColor: colors.card,
    },
    half: { flex: 1, marginHorizontal: 6 },
  });
