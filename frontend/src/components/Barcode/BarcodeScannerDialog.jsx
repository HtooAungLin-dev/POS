import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import {
  CameraAlt,
  Close,
  Keyboard,
  QrCodeScanner,
  Search,
} from '@mui/icons-material';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { products as productsApi } from '../../services/api';
import { playScanBeep } from '../../utils/barcode';

const SAMPLE_BARCODES = [
  { label: 'Wireless Keyboard', code: '8851000001014' },
  { label: 'ANC Headphones', code: '8851000001021' },
  { label: '65W GaN Charger', code: '8851000001120' },
];

const BarcodeScannerDialog = ({
  open,
  onClose,
  onProductFound,
  onScan,
  mode = 'lookup', // 'lookup' (queries API -> onProductFound) | 'raw' (returns barcode string -> onScan)
  title = 'Barcode & SKU Scanner',
}) => {
  const [tab, setTab] = useState(0); // 0 = USB/Manual, 1 = Camera
  const [manualCode, setManualCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [devices, setDevices] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');

  const videoRef = useRef(null);
  const controlsRef = useRef(null);
  const inputRef = useRef(null);
  const lastDecodedRef = useRef({ code: '', ts: 0 });

  const stopCamera = () => {
    try {
      controlsRef.current?.stop();
    } catch {
      // Ignore cleanup errors
    }
    controlsRef.current = null;
    setCameraActive(false);
  };

  useEffect(() => {
    if (!open) {
      stopCamera();
      setError('');
      setCameraError('');
      setManualCode('');
      return;
    }
    if (tab === 0) {
      setTimeout(() => inputRef.current?.focus(), 120);
    }
  }, [open, tab]);

  const handleResolvedCode = async (rawCode) => {
    const code = String(rawCode || '').trim();
    if (!code) return;

    setError('');
    if (mode === 'raw') {
      playScanBeep(true);
      onScan?.(code);
      onClose?.();
      return;
    }

    setLoading(true);
    try {
      const response = await productsApi.searchByBarcode(code);
      playScanBeep(true);
      onProductFound?.(response.data);
      onClose?.();
    } catch (err) {
      playScanBeep(false);
      setError(
        err.response?.data?.error ||
          `No product found for barcode or SKU "${code}".`
      );
    } finally {
      setLoading(false);
    }
  };

  // Start camera scanning when tab === 1 and dialog is open
  useEffect(() => {
    if (!open || tab !== 1) {
      stopCamera();
      return;
    }

    let cancelled = false;
    const startCamera = async () => {
      setCameraError('');
      try {
        const videoDevices = await BrowserMultiFormatReader.listVideoInputDevices();
        if (cancelled) return;
        setDevices(videoDevices);
        if (videoDevices.length === 0) {
          setCameraError('No camera detected on this device. Use a USB scanner or manual input.');
          return;
        }
        const preferred =
          selectedDeviceId ||
          videoDevices.find((d) => /back|rear|environment/i.test(d.label))?.deviceId ||
          videoDevices[0].deviceId;
        if (!selectedDeviceId) {
          setSelectedDeviceId(preferred);
        }

        const reader = new BrowserMultiFormatReader();
        setCameraActive(true);
        const controls = await reader.decodeFromVideoDevice(
          preferred,
          videoRef.current,
          (result) => {
            if (!result || cancelled) return;
            const text = result.getText();
            const now = Date.now();
            if (lastDecodedRef.current.code === text && now - lastDecodedRef.current.ts < 1500) {
              return;
            }
            lastDecodedRef.current = { code: text, ts: now };
            stopCamera();
            handleResolvedCode(text);
          }
        );
        if (cancelled) {
          controls?.stop();
        } else {
          controlsRef.current = controls;
        }
      } catch (err) {
        if (!cancelled) {
          setCameraActive(false);
          setCameraError(
            err?.message?.includes('Permission') || err?.name === 'NotAllowedError'
              ? 'Camera permission was denied. Allow camera access or switch to USB / Manual tab.'
              : 'Unable to access camera in this browser context. You can use USB scanner or manual entry.'
          );
        }
      }
    };

    startCamera();
    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [open, tab, selectedDeviceId]);

  const handleSubmitManual = (e) => {
    e.preventDefault();
    handleResolvedCode(manualCode);
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          pb: 1,
        }}
      >
        <Stack direction="row" spacing={1.25} alignItems="center">
          <QrCodeScanner color="primary" />
          <Typography variant="h6" fontWeight={700}>
            {title}
          </Typography>
        </Stack>
        <IconButton size="small" onClick={onClose}>
          <Close fontSize="small" />
        </IconButton>
      </DialogTitle>

      <Box sx={{ borderBottom: 1, borderColor: 'divider', px: 3 }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)}>
          <Tab icon={<Keyboard fontSize="small" />} iconPosition="start" label="USB Scanner / Manual" />
          <Tab icon={<CameraAlt fontSize="small" />} iconPosition="start" label="Camera Scanner" />
        </Tabs>
      </Box>

      <DialogContent sx={{ pt: 2.5 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        {tab === 0 ? (
          <Stack spacing={2.5}>
            <Typography variant="body2" color="text.secondary">
              Point a USB / Bluetooth barcode scanner at a label (auto-submits on Enter), or type a
              13-digit barcode or product SKU below.
            </Typography>
            <Box component="form" onSubmit={handleSubmitManual}>
              <TextField
                inputRef={inputRef}
                fullWidth
                autoFocus
                label="Barcode or SKU"
                placeholder="e.g. 8851000001014 or ELE-001-2026"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                InputProps={{
                  className: 'font-mono',
                  startAdornment: (
                    <InputAdornment position="start">
                      <QrCodeScanner fontSize="small" color="primary" />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <Button
                        type="submit"
                        variant="contained"
                        size="small"
                        disabled={loading || !manualCode.trim()}
                        startIcon={loading ? <CircularProgress size={14} color="inherit" /> : <Search />}
                      >
                        {mode === 'raw' ? 'Use Code' : 'Lookup'}
                      </Button>
                    </InputAdornment>
                  ),
                }}
              />
            </Box>

            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                Quick Test Barcodes:
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {SAMPLE_BARCODES.map((sample) => (
                  <Chip
                    key={sample.code}
                    label={`${sample.label} · ${sample.code}`}
                    size="small"
                    variant="outlined"
                    clickable
                    onClick={() => {
                      setManualCode(sample.code);
                      handleResolvedCode(sample.code);
                    }}
                    sx={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.72rem' }}
                  />
                ))}
              </Stack>
            </Box>
          </Stack>
        ) : (
          <Stack spacing={2}>
            {devices.length > 1 && (
              <FormControl size="small" fullWidth>
                <InputLabel>Camera</InputLabel>
                <Select
                  label="Camera"
                  value={selectedDeviceId}
                  onChange={(e) => setSelectedDeviceId(e.target.value)}
                >
                  {devices.map((d, idx) => (
                    <MenuItem key={d.deviceId} value={d.deviceId}>
                      {d.label || `Camera ${idx + 1}`}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}

            {cameraError ? (
              <Alert severity="warning">{cameraError}</Alert>
            ) : (
              <Box
                sx={{
                  position: 'relative',
                  width: '100%',
                  height: 280,
                  borderRadius: 2,
                  overflow: 'hidden',
                  bgcolor: '#0F172A',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <video
                  ref={videoRef}
                  muted
                  playsInline
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <Box
                  sx={{
                    position: 'absolute',
                    inset: 0,
                    pointerEvents: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Box
                    sx={{
                      width: '72%',
                      height: 110,
                      border: '2px solid',
                      borderColor: 'secondary.light',
                      borderRadius: 2,
                      boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.45)',
                    }}
                  />
                </Box>
                {!cameraActive && (
                  <CircularProgress
                    size={32}
                    sx={{ position: 'absolute', color: '#FFFFFF' }}
                  />
                )}
              </Box>
            )}

            <Typography variant="caption" color="text.secondary" textAlign="center">
              Supports EAN-13, EAN-8, Code-128, Code-39, UPC-A, and QR codes.
            </Typography>
          </Stack>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} color="inherit">
          Cancel
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default BarcodeScannerDialog;
