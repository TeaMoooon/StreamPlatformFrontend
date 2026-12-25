import { useEffect, useMemo, useState } from 'react';
import { Box, Button, Checkbox, FormControlLabel, FormGroup, MenuItem, TextField, Typography } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import { useHeaderModal } from '../../../context/HeaderModalContext';
import { settingsFieldSx, settingsPrimaryButtonSx } from '../../settingsPage/settings.styles';
import {
  AUDIO_BITRATE_MAX,
  AUDIO_BITRATE_MIN,
  type ObsFps,
  type ObsHeight,
  type ObsMultitrackChoice,
  type ObsResolution,
  OBS_ENCODERS,
  OBS_RESOLUTIONS,
  availableHeights,
  buildObsMultitrackJson,
  defaultHeights,
  defaultVideoBitrate,
  loadObsMultitrackChoice,
  obsConfigError,
  saveObsMultitrackChoice,
  VIDEO_BITRATE_MAX,
  VIDEO_BITRATE_MIN,
  videoBitrate,
} from './obsMultitrackConfig';

const selectFieldSx = {
  ...settingsFieldSx,
  minWidth: 0,
  '& .MuiSelect-icon': { color: 'rgba(255,255,255,0.6)' },
};

const choiceGridSx = {
  display: 'grid',
  gap: 1,
  gridTemplateColumns: '1fr',
  gridTemplateAreas: '"gpu" "res" "fps"',
  '@media (min-width: 768px)': {
    gridTemplateColumns: '1fr 1fr',
    gridTemplateAreas: '"gpu fps" "res res"',
  },
  '@media (min-width: 1200px)': {
    gridTemplateColumns: '1.3fr 1.5fr 0.7fr',
    gridTemplateAreas: '"gpu res fps"',
  },
};

const bitrateGridSx = {
  display: 'grid',
  gap: 1,
  gridTemplateColumns: '1fr',
  '@media (min-width: 768px)': {
    gridTemplateColumns: '1fr 1fr',
  },
  '@media (min-width: 1200px)': {
    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
  },
};

const selectMenuProps = {
  PaperProps: {
    sx: {
      bgcolor: '#16161d',
      color: '#fff',
      border: '1px solid rgba(255,255,255,0.12)',
    },
  },
};

const sectionTitleSx = { fontSize: 13, fontWeight: 700, color: '#fff', lineHeight: 1.2 };
const sectionHintSx = { fontSize: 12, color: 'rgba(255,255,255,0.45)', lineHeight: 1.3 };

const disclosureButtonSx = {
  justifyContent: 'space-between',
  width: '100%',
  textTransform: 'none',
  color: '#fff',
  borderColor: 'rgba(255,255,255,0.22)',
  bgcolor: 'rgba(255,255,255,0.04)',
  px: 1.25,
  py: 0.75,
  '&:hover': {
    borderColor: 'rgba(142,123,255,0.55)',
    bgcolor: 'rgba(142,123,255,0.12)',
  },
};

const toggleHeight = (heights: ObsHeight[], height: ObsHeight): ObsHeight[] => {
  if (heights.includes(height)) return heights.filter((item) => item !== height);
  return [...heights, height];
};

export const ObsQualityConfig = () => {
  const { showAlert } = useHeaderModal();
  const [choice, setChoice] = useState<ObsMultitrackChoice>(loadObsMultitrackChoice);
  const [panelOpen, setPanelOpen] = useState(false);
  const [bitrateOpen, setBitrateOpen] = useState(false);
  const [jsonOpen, setJsonOpen] = useState(false);

  useEffect(() => {
    saveObsMultitrackChoice(choice);
  }, [choice]);

  const error = obsConfigError(choice);
  const json = useMemo(() => (error ? '' : buildObsMultitrackJson(choice)), [choice, error]);
  const selectedHeights = [...choice.heights].filter((height) => height <= choice.resolution).sort((a, b) => b - a);

  const update = (patch: Partial<ObsMultitrackChoice>) => setChoice((prev) => ({ ...prev, ...patch }));
  const encoderLabel = OBS_ENCODERS.find((item) => item.id === choice.encoder)?.label ?? '';
  const summary = `${encoderLabel} · ${choice.resolution}p · ${choice.fps}`;

  const handleCopy = async () => {
    if (!json) return;
    try {
      await navigator.clipboard.writeText(json);
      showAlert('Настройка скопирована', 'success');
    } catch {
      showAlert('Не удалось скопировать', 'error');
    }
  };

  return (
    <Box sx={{ pt: 1.5, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
      <Button
        type="button"
        variant="outlined"
        aria-expanded={panelOpen}
        onClick={() => setPanelOpen((open) => !open)}
        endIcon={
          <ExpandMoreIcon sx={{ transform: panelOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
        }
        sx={disclosureButtonSx}
      >
        <Box sx={{ textAlign: 'left' }}>
          <Typography sx={sectionTitleSx}>Качества для зрителей</Typography>
          <Typography sx={sectionHintSx}>{summary}</Typography>
        </Box>
      </Button>

      {panelOpen && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, mt: 1.25 }}>
          <Typography sx={sectionHintSx}>
            Разрешение — как в OBS → Настройки → Видео. Выше него качество не отправляем.
          </Typography>

          <Box sx={choiceGridSx}>
            <TextField
              select
              size="small"
              label="Видеокарта"
              sx={{ ...selectFieldSx, gridArea: 'gpu' }}
              value={choice.encoder}
              onChange={(event) => update({ encoder: event.target.value as ObsMultitrackChoice['encoder'] })}
              SelectProps={{ MenuProps: selectMenuProps }}
            >
              {OBS_ENCODERS.map((encoder) => (
                <MenuItem key={encoder.id} value={encoder.id}>
                  {encoder.label}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              size="small"
              label="Разрешение"
              sx={{ ...selectFieldSx, gridArea: 'res' }}
              value={choice.resolution}
              onChange={(event) => {
                const resolution = Number(event.target.value) as ObsResolution;
                update({ resolution, heights: defaultHeights(resolution) });
              }}
              SelectProps={{ MenuProps: selectMenuProps }}
            >
              {OBS_RESOLUTIONS.map((item) => (
                <MenuItem key={item.height} value={item.height}>
                  {item.label}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              size="small"
              label="Кадры"
              sx={{ ...selectFieldSx, gridArea: 'fps' }}
              value={choice.fps}
              onChange={(event) => update({ fps: Number(event.target.value) as ObsFps })}
              SelectProps={{ MenuProps: selectMenuProps }}
            >
              <MenuItem value={60}>60</MenuItem>
              <MenuItem value={30}>30</MenuItem>
            </TextField>
          </Box>

          <Box>
            <Typography sx={{ ...sectionTitleSx, mb: 0.25 }}>Какие качества отправить</Typography>
            <FormGroup row>
              {availableHeights(choice.resolution).map((height) => (
                <FormControlLabel
                  key={height}
                  sx={{ mr: 1.5, my: 0 }}
                  control={
                    <Checkbox
                      size="small"
                      checked={choice.heights.includes(height)}
                      onChange={() => update({ heights: toggleHeight(choice.heights, height) })}
                      sx={{ color: 'rgba(255,255,255,0.55)', '&.Mui-checked': { color: '#8e7bff' }, py: 0.5 }}
                    />
                  }
                  label={<Typography sx={{ fontSize: 13, color: '#fff' }}>{height}p</Typography>}
                />
              ))}
            </FormGroup>
            {error === 'Выберите хотя бы одно качество' && (
              <Typography sx={{ fontSize: 12, color: '#ff8a8a' }}>{error}</Typography>
            )}
          </Box>

          <Button
            type="button"
            variant="outlined"
            aria-expanded={bitrateOpen}
            onClick={() => setBitrateOpen((open) => !open)}
            endIcon={
              <ExpandMoreIcon
                sx={{ transform: bitrateOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }}
              />
            }
            sx={disclosureButtonSx}
          >
            <Box sx={{ textAlign: 'left' }}>
              <Typography sx={sectionTitleSx}>Битрейт</Typography>
              <Typography sx={sectionHintSx}>кбит/с, если обычные значения не подходят</Typography>
            </Box>
          </Button>
          {bitrateOpen && (
            <Box sx={bitrateGridSx}>
              {selectedHeights.map((height) => {
                const value = videoBitrate(choice, height);
                const isAuto = choice.bitrateOverrides[height] === undefined;
                return (
                  <TextField
                    key={height}
                    label={`${height}p${isAuto ? ' · обычно' : ''}`}
                    type="number"
                    size="small"
                    value={value}
                    onChange={(event) => {
                      const raw = event.target.value;
                      setChoice((prev) => {
                        const next = { ...prev.bitrateOverrides };
                        if (raw === '' || Number(raw) === defaultVideoBitrate(height, prev.fps)) {
                          delete next[height];
                        } else {
                          const parsed = Number(raw);
                          if (Number.isInteger(parsed)) next[height] = parsed;
                        }
                        return { ...prev, bitrateOverrides: next };
                      });
                    }}
                    sx={{ ...settingsFieldSx, minWidth: 0 }}
                    inputProps={{ min: VIDEO_BITRATE_MIN, max: VIDEO_BITRATE_MAX, step: 100 }}
                  />
                );
              })}
              <TextField
                label="Звук"
                type="number"
                size="small"
                value={choice.audioBitrate}
                onChange={(event) => {
                  const parsed = Number(event.target.value);
                  if (Number.isInteger(parsed)) update({ audioBitrate: parsed });
                }}
                sx={{ ...settingsFieldSx, minWidth: 0 }}
                inputProps={{ min: AUDIO_BITRATE_MIN, max: AUDIO_BITRATE_MAX, step: 16 }}
              />
            </Box>
          )}

          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
            <Button
              type="button"
              variant="contained"
              disabled={!json}
              onClick={handleCopy}
              startIcon={<ContentCopyOutlinedIcon />}
              sx={settingsPrimaryButtonSx}
            >
              Скопировать
            </Button>
            <Button
              type="button"
              variant="outlined"
              aria-expanded={jsonOpen}
              onClick={() => setJsonOpen((open) => !open)}
              endIcon={
                <ExpandMoreIcon
                  sx={{ transform: jsonOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }}
                />
              }
              sx={{ ...disclosureButtonSx, width: 'auto' }}
            >
              {jsonOpen ? 'Скрыть JSON' : 'Показать JSON'}
            </Button>
          </Box>
          {error && error !== 'Выберите хотя бы одно качество' && (
            <Typography sx={{ fontSize: 12, color: '#ff8a8a' }}>{error}</Typography>
          )}
          {jsonOpen && (
            <TextField
              fullWidth
              multiline
              minRows={6}
              value={json}
              placeholder={error ?? ''}
              InputProps={{ readOnly: true }}
              sx={{
                ...settingsFieldSx,
                '& .MuiOutlinedInput-input': {
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
                  fontSize: 12,
                  lineHeight: 1.45,
                },
              }}
            />
          )}
          <Typography sx={{ fontSize: 11, color: 'rgba(255,255,255,0.35)', lineHeight: 1.4 }}>
            OBS 31 или новее: Настройки → Эфир → Custom → Multitrack Video и Config Override. Сервер и ключ — в полях
            выше.
          </Typography>
        </Box>
      )}
    </Box>
  );
};
