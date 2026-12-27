import { useEffect, useState } from 'react';
import { Box, Button, Dialog, Typography } from '@mui/material';
import { SupportTicketAttachment, fetchTicketAttachmentBlob } from '../../api/supportTicketsApi';

type Props = {
  ticketId: number;
  files: SupportTicketAttachment[];
  loadBlob?: (attachmentId: number) => Promise<Blob>;
};

const isImage = (file: SupportTicketAttachment) =>
  file.contentType.startsWith('image/') || /\.(png|jpe?g|gif|webp)$/i.test(file.fileName);

export const TicketAttachments = ({ ticketId, files, loadBlob }: Props) => {
  const [urls, setUrls] = useState<Record<number, string>>({});
  const [errors, setErrors] = useState<Record<number, string>>({});
  const [preview, setPreview] = useState<{ url: string; name: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const created: string[] = [];
    setUrls({});
    setErrors({});
    void Promise.all(
      files.map(async (file) => {
        try {
          const blob = await (loadBlob ? loadBlob(file.id) : fetchTicketAttachmentBlob(ticketId, file.id));
          const url = URL.createObjectURL(blob);
          created.push(url);
          if (!cancelled) setUrls((prev) => ({ ...prev, [file.id]: url }));
        } catch {
          if (!cancelled) setErrors((prev) => ({ ...prev, [file.id]: 'Файл не открылся' }));
        }
      })
    );
    return () => {
      cancelled = true;
      created.forEach((url) => URL.revokeObjectURL(url));
    };
    // files identity changes every parent render; key by ids
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticketId, files.map((file) => file.id).join(',')]);

  if (files.length === 0) return null;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      <Typography sx={{ fontSize: 12, color: 'rgba(255,255,255,0.45)' }}>Файлы</Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        {files.map((file) => {
          const url = urls[file.id];
          if (errors[file.id]) {
            return (
              <Typography key={file.id} sx={{ fontSize: 13, color: '#ff8a8a' }}>
                {file.fileName}: {errors[file.id]}
              </Typography>
            );
          }
          if (isImage(file)) {
            return (
              <Box
                key={file.id}
                component="button"
                onClick={() => url && setPreview({ url, name: file.fileName })}
                sx={{
                  p: 0,
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: 1,
                  overflow: 'hidden',
                  background: 'rgba(255,255,255,0.04)',
                  cursor: url ? 'pointer' : 'default',
                  width: 120,
                  maxWidth: '100%',
                }}
              >
                {url ? (
                  <Box
                    component="img"
                    src={url}
                    alt={file.fileName}
                    sx={{ display: 'block', width: '100%', height: 90, objectFit: 'cover' }}
                  />
                ) : (
                  <Typography sx={{ fontSize: 12, color: 'rgba(255,255,255,0.45)', p: 1 }}>{file.fileName}</Typography>
                )}
              </Box>
            );
          }
          return (
            <Button
              key={file.id}
              component={url ? 'a' : 'button'}
              href={url}
              download={file.fileName}
              target="_blank"
              rel="noopener"
              disabled={!url}
              sx={{ textTransform: 'none', color: '#cfc5ff', justifyContent: 'flex-start' }}
            >
              {file.fileName}
            </Button>
          );
        })}
      </Box>
      <Dialog
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { bgcolor: '#121218', m: 1, maxHeight: 'calc(100dvh - 16px)' } }}
      >
        {preview && (
          <Box sx={{ p: 1, overflow: 'auto' }}>
            <Box
              component="img"
              src={preview.url}
              alt={preview.name}
              sx={{
                display: 'block',
                width: '100%',
                height: 'auto',
                maxHeight: 'calc(100dvh - 48px)',
                objectFit: 'contain',
              }}
            />
          </Box>
        )}
      </Dialog>
    </Box>
  );
};
