import React, { useMemo, useRef, useState } from 'react';
import ReactDOM from 'react-dom';
import {
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { ContentCopy, Download, Print, QrCode2 } from '@mui/icons-material';
import { encodeCode128B } from '../../utils/barcode';
import { formatCurrency } from '../../utils/utilitys';

export function BarcodeSvg({
  value,
  height = 56,
  barWidth = 1.6,
  showText = true,
  fontSize = 12,
  style = {},
}) {
  const widths = useMemo(() => encodeCode128B(value), [value]);

  if (!widths || !value) {
    return (
      <Box
        sx={{
          py: 2,
          px: 3,
          borderRadius: 1.5,
          border: '1px dashed',
          borderColor: 'divider',
          textAlign: 'center',
        }}
      >
        <Typography variant="caption" color="text.secondary">
          No barcode value assigned
        </Typography>
      </Box>
    );
  }

  const quietZone = 10;
  const totalModules = widths.reduce((sum, w) => sum + w, 0);
  const svgWidth = Math.ceil((totalModules + quietZone * 2) * barWidth);
  const textHeight = showText ? fontSize + 8 : 0;
  const svgHeight = height + textHeight + 8;

  const rects = [];
  let cursor = quietZone;
  for (let i = 0; i < widths.length; i++) {
    const w = widths[i];
    if (i % 2 === 0) {
      rects.push(
        <rect
          key={i}
          x={cursor * barWidth}
          y={4}
          width={w * barWidth}
          height={height}
          fill="#0F172A"
        />
      );
    }
    cursor += w;
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${svgWidth} ${svgHeight}`}
      width="100%"
      height={svgHeight}
      style={{ maxWidth: svgWidth, display: 'block', background: '#FFFFFF', ...style }}
      role="img"
      aria-label={`Barcode ${value}`}
    >
      <rect x={0} y={0} width={svgWidth} height={svgHeight} fill="#FFFFFF" />
      {rects}
      {showText && (
        <text
          x={svgWidth / 2}
          y={height + fontSize + 5}
          textAnchor="middle"
          fontFamily="'JetBrains Mono', monospace"
          fontSize={fontSize}
          fontWeight="600"
          fill="#0F172A"
          letterSpacing="1.5"
        >
          {value}
        </text>
      )}
    </svg>
  );
}

const BarcodeDisplay = ({
  value,
  productName = '',
  sku = '',
  price = null,
  height = 56,
  showActions = true,
  compact = false,
}) => {
  const svgWrapperRef = useRef(null);
  const [copied, setCopied] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [labelCount, setLabelCount] = useState(8);
  const [includePrice, setIncludePrice] = useState(true);
  const [includeName, setIncludeName] = useState(true);
  const [printingActive, setPrintingActive] = useState(false);

  const handleCopy = () => {
    if (!value) return;
    navigator.clipboard?.writeText(String(value));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadSvg = () => {
    const svgEl = svgWrapperRef.current?.querySelector('svg');
    if (!svgEl) return;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svgEl);
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `barcode-${sku || value}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const triggerLabelPrint = () => {
    setPrintingActive(true);
    document.body.classList.add('pos-printing');
    const cleanup = () => {
      document.body.classList.remove('pos-printing');
      setPrintingActive(false);
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    setTimeout(() => {
      window.print();
      setTimeout(cleanup, 1000);
    }, 80);
  };

  const printPortalRoot =
    typeof document !== 'undefined' ? document.getElementById('pos-print-root') : null;

  const count = Math.min(24, Math.max(1, Number(labelCount) || 1));

  return (
    <>
      <Box
        sx={{
          p: compact ? 1.5 : 2,
          borderRadius: 2,
          bgcolor: '#FFFFFF',
          border: '1px solid',
          borderColor: 'divider',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 1,
        }}
      >
        <Box ref={svgWrapperRef} sx={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
          <BarcodeSvg value={value} height={height} />
        </Box>

        {showActions && value && (
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" justifyContent="center">
            <Tooltip title={copied ? 'Copied!' : 'Copy barcode'}>
              <IconButton size="small" onClick={handleCopy} sx={{ color: '#334155' }}>
                <ContentCopy fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Download SVG">
              <IconButton size="small" onClick={handleDownloadSvg} sx={{ color: '#334155' }}>
                <Download fontSize="small" />
              </IconButton>
            </Tooltip>
            <Button
              size="small"
              variant="outlined"
              startIcon={<Print fontSize="small" />}
              onClick={() => setPrintOpen(true)}
              sx={{ borderColor: '#CBD5E1', color: '#0F172A' }}
            >
              Print Labels
            </Button>
          </Stack>
        )}
      </Box>

      <Dialog open={printOpen} onClose={() => setPrintOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 700 }}>
          <QrCode2 color="primary" />
          Print Barcode Labels
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center">
              <TextField
                label="Number of Labels (1 - 24)"
                type="number"
                size="small"
                value={labelCount}
                onChange={(e) => setLabelCount(Math.min(24, Math.max(1, Number(e.target.value) || 1)))}
                inputProps={{ min: 1, max: 24 }}
                sx={{ width: { xs: '100%', sm: 200 } }}
              />
              <FormControlLabel
                control={
                  <Checkbox checked={includeName} onChange={(e) => setIncludeName(e.target.checked)} />
                }
                label="Show Product Name & SKU"
              />
              {price !== null && (
                <FormControlLabel
                  control={
                    <Checkbox checked={includePrice} onChange={(e) => setIncludePrice(e.target.checked)} />
                  }
                  label="Show MMK Price"
                />
              )}
            </Stack>

            <Box
              sx={{
                p: 2,
                bgcolor: 'background.default',
                borderRadius: 2,
                border: '1px solid',
                borderColor: 'divider',
                display: 'flex',
                justifyContent: 'center',
              }}
            >
              <Box
                sx={{
                  width: 240,
                  p: 1.5,
                  bgcolor: '#FFFFFF',
                  color: '#0F172A',
                  border: '1px dashed #94A3B8',
                  borderRadius: 1,
                  textAlign: 'center',
                }}
              >
                {includeName && productName && (
                  <Typography
                    variant="caption"
                    sx={{ fontWeight: 700, display: 'block', color: '#0F172A' }}
                    noWrap
                  >
                    {productName}
                  </Typography>
                )}
                {includeName && sku && (
                  <Typography
                    variant="caption"
                    className="font-mono"
                    sx={{ fontSize: '0.68rem', color: '#475569', display: 'block', mb: 0.5 }}
                  >
                    {sku}
                  </Typography>
                )}
                <BarcodeSvg value={value} height={40} barWidth={1.35} fontSize={10} />
                {includePrice && price !== null && (
                  <Typography
                    variant="subtitle2"
                    className="tabular-nums"
                    sx={{ fontWeight: 800, color: '#0F172A', mt: 0.5 }}
                  >
                    {formatCurrency(price)}
                  </Typography>
                )}
              </Box>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setPrintOpen(false)} color="inherit">
            Close
          </Button>
          <Button variant="contained" startIcon={<Print />} onClick={triggerLabelPrint}>
            Print {count} {count === 1 ? 'Label' : 'Labels'}
          </Button>
        </DialogActions>
      </Dialog>

      {printingActive &&
        printPortalRoot &&
        ReactDOM.createPortal(
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '8mm',
              padding: '4mm',
              background: '#FFFFFF',
              color: '#000000',
            }}
          >
            {Array.from({ length: count }).map((_, idx) => (
              <div
                key={idx}
                style={{
                  border: '1px dashed #94A3B8',
                  borderRadius: '4px',
                  padding: '6px 8px',
                  textAlign: 'center',
                  pageBreakInside: 'avoid',
                  background: '#FFFFFF',
                }}
              >
                {includeName && productName && (
                  <div
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      marginBottom: '2px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {productName}
                  </div>
                )}
                {includeName && sku && (
                  <div style={{ fontSize: '9px', fontFamily: 'monospace', marginBottom: '2px' }}>
                    {sku}
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <BarcodeSvg value={value} height={38} barWidth={1.3} fontSize={10} />
                </div>
                {includePrice && price !== null && (
                  <div style={{ fontSize: '12px', fontWeight: 800, marginTop: '2px' }}>
                    {formatCurrency(price)}
                  </div>
                )}
              </div>
            ))}
          </div>,
          printPortalRoot
        )}
    </>
  );
};

export default BarcodeDisplay;
