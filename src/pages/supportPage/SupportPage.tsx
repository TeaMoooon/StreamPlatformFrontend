import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Chip,
  CircularProgress,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { appLayout } from '../../layout/index';
import { ContainerBox } from '../../components/StylesComponents';
import { ModalComponent } from '../../components/modal/ModalComponent';
import { useAppSelector } from '../../hooks/redux';
import { useHeaderModal } from '../../context/HeaderModalContext';
import {
  SupportTicket,
  TICKET_CATEGORY_OPTIONS,
  TicketCategory,
  createSupportTicket,
  fetchMyTickets,
  openTicketAttachment,
  replyMyTicket,
  uploadTicketAttachments,
} from '../../api/supportTicketsApi';
import { settingsFieldSx } from '../settingsPage/settings.styles';

const ARTICLES = [
  {
    title: 'Как смотреть трансляцию',
    body: 'Откройте канал из каталога на главной. Если эфир идёт, плеер подключится сам. Когда стрима нет, на странице канала это видно.',
  },
  {
    title: 'Как начать стрим',
    body: 'Войдите в аккаунт и откройте «Панель стрима». Скопируйте сервер (RTMP URL) и ключ. В OBS: «Настройки → Эфир» → сервис Custom → вставьте оба значения и начните трансляцию. После сброса ключа обновите его в OBS.',
  },
  {
    title: 'Как войти и зарегистрироваться',
    body: 'Кнопка профиля в шапке открывает «Войти» и «Зарегистрироваться». Это одно окно с двумя вкладками.',
  },
  {
    title: 'Если ответа здесь нет',
    body: 'Напишите ниже. Нужен вход: ответ сотрудника придёт в это обращение и в уведомления. Жалобу на нарушение отправляйте через «Пожаловаться» на канале или в чате. Наказания и апелляции — в «Настройки → Поддержка».',
  },
];

const parsePositiveInt = (value: string | null) => {
  if (!value) return null;
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
};

const statusLabel = (status: string) => {
  const map: Record<string, string> = {
    open: 'Открыт',
    in_progress: 'В работе',
    waiting_user: 'Ждёт вас',
    resolved: 'Решён',
    closed: 'Закрыт',
  };
  return map[status] || status;
};

const focusBorder = '1px solid rgba(142,123,255,0.65)';
const focusGlow = '0 0 0 1px rgba(142,123,255,0.25)';

export const SupportPage = appLayout(function SupportPage() {
  const { isAuth } = useAppSelector((state) => state.user);
  const { showAlert } = useHeaderModal();
  const [searchParams, setSearchParams] = useSearchParams();
  const [openModal, setOpenModal] = useState(false);
  const [authTab, setAuthTab] = useState<0 | 1>(0);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [category, setCategory] = useState<TicketCategory>('other');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [focusMessageId, setFocusMessageId] = useState<number | null>(null);
  const [reply, setReply] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  const openAuth = (tab: 0 | 1) => {
    setAuthTab(tab);
    setOpenModal(true);
  };

  const load = useCallback(async () => {
    setIsLoading(true);
    const result = await fetchMyTickets();
    setIsLoading(false);
    if (!result.success) {
      showAlert(result.message || 'Не удалось загрузить вопросы', 'error');
      return;
    }
    setTickets(result.tickets);
  }, [showAlert]);

  useEffect(() => {
    if (!isAuth) {
      setTickets([]);
      setActiveId(null);
      return;
    }
    void load();
  }, [isAuth, load]);

  useEffect(() => {
    if (!isAuth || isLoading) return;
    const ticketId = parsePositiveInt(searchParams.get('ticket'));
    const messageId = parsePositiveInt(searchParams.get('message'));
    if (!ticketId && !messageId) return;

    if (ticketId && tickets.some((ticket) => ticket.id === ticketId)) {
      setActiveId(ticketId);
      if (messageId) setFocusMessageId(messageId);
    } else if (ticketId) {
      showAlert('Вопрос не найден', 'warning');
    }
    setSearchParams({}, { replace: true });
  }, [isAuth, isLoading, tickets, searchParams, setSearchParams, showAlert]);

  useEffect(() => {
    if (focusMessageId == null) return;
    const timer = window.setTimeout(() => {
      document.getElementById(`support-message-${focusMessageId}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [focusMessageId, activeId]);

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    setIsSubmitting(true);
    const result = await createSupportTicket({
      category,
      subject: subject.trim(),
      message: message.trim(),
    });
    setIsSubmitting(false);
    if (!result.success) {
      showAlert(result.message || 'Не удалось отправить вопрос', 'error');
      return;
    }
    if (files.length > 0) {
      const uploaded = await uploadTicketAttachments(result.ticket.id, files);
      showAlert(
        uploaded.success ? 'Вопрос отправлен' : uploaded.message || 'Вопрос отправлен, файл не прикрепился',
        uploaded.success ? 'success' : 'error'
      );
    } else {
      showAlert('Вопрос отправлен', 'success');
    }
    setSubject('');
    setMessage('');
    setFiles([]);
    setActiveId(result.ticket.id);
    await load();
  };

  const handleReply = async (id: number) => {
    if (!reply.trim()) return;
    setBusyId(id);
    const result = await replyMyTicket(id, reply.trim());
    setBusyId(null);
    if (!result.success) {
      showAlert(result.message || 'Не удалось отправить', 'error');
      return;
    }
    setReply('');
    await load();
  };

  const active = useMemo(() => tickets.find((ticket) => ticket.id === activeId) || null, [tickets, activeId]);
  const canSubmit = subject.trim().length >= 3 && message.trim().length >= 5;

  return (
    <Box className="page" sx={{ width: '100%' }}>
      <ContainerBox sx={{ maxWidth: 880 }}>
        <Box>
          <Typography sx={{ fontSize: 28, fontWeight: 700, color: '#fff' }}>Поддержка</Typography>
          <Typography sx={{ fontSize: 14, color: 'rgba(255,255,255,0.5)', mt: 0.75, lineHeight: 1.45 }}>
            Сначала короткий ответ. Если его нет — напишите, и сотрудник ответит в обращении.
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          {ARTICLES.map((article) => (
            <Accordion
              key={article.title}
              disableGutters
              sx={{
                bgcolor: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: '12px !important',
                '&:before': { display: 'none' },
                boxShadow: 'none',
              }}
            >
              <AccordionSummary expandIcon={<ExpandMoreIcon sx={{ color: 'rgba(255,255,255,0.55)' }} />}>
                <Typography sx={{ fontSize: 15, fontWeight: 700, color: '#fff' }}>{article.title}</Typography>
              </AccordionSummary>
              <AccordionDetails>
                <Typography sx={{ fontSize: 14, color: 'rgba(255,255,255,0.78)', lineHeight: 1.5 }}>
                  {article.body}
                </Typography>
              </AccordionDetails>
            </Accordion>
          ))}
        </Box>

        <Box
          id="support-contact"
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
            p: 2.5,
            borderRadius: 2,
            bgcolor: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <Box>
            <Typography sx={{ fontSize: 18, fontWeight: 700, color: '#fff' }}>Не нашли ответ</Typography>
            <Typography sx={{ fontSize: 13, color: 'rgba(255,255,255,0.45)', mt: 0.5 }}>
              Вопрос по аккаунту или стриму. Ответ придёт в обращение и в колокольчик.
            </Typography>
          </Box>

          {!isAuth ? (
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Button
                variant="contained"
                onClick={() => openAuth(0)}
                sx={{ textTransform: 'none', bgcolor: '#6d5dfb', '&:hover': { bgcolor: '#8e7bff' } }}
              >
                Войти
              </Button>
              <Button
                variant="outlined"
                onClick={() => openAuth(1)}
                sx={{ textTransform: 'none', color: '#fff', borderColor: 'rgba(255,255,255,0.2)' }}
              >
                Зарегистрироваться
              </Button>
            </Box>
          ) : isLoading && tickets.length === 0 ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
              <CircularProgress size={28} sx={{ color: '#8e7bff' }} />
            </Box>
          ) : (
            <>
              <Box component="form" onSubmit={handleCreate} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                <TextField
                  select
                  label="Категория"
                  value={category}
                  onChange={(event) => setCategory(event.target.value as TicketCategory)}
                  sx={settingsFieldSx}
                  fullWidth
                >
                  {TICKET_CATEGORY_OPTIONS.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  label="Тема"
                  value={subject}
                  onChange={(event) => setSubject(event.target.value.slice(0, 200))}
                  sx={settingsFieldSx}
                  fullWidth
                />
                <TextField
                  label="Сообщение"
                  value={message}
                  onChange={(event) => setMessage(event.target.value.slice(0, 4000))}
                  multiline
                  minRows={3}
                  sx={settingsFieldSx}
                  fullWidth
                />
                <Box>
                  <Button component="label" sx={{ textTransform: 'none', color: '#cfc5ff', p: 0, minWidth: 0 }}>
                    Прикрепить чек или скрин (до 2 файлов, каждый до 5 МБ)
                    <input
                      hidden
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      multiple
                      onChange={(event) => {
                        const picked = Array.from(event.target.files || []).slice(0, 2);
                        const tooBig = picked.find((file) => file.size > 5 * 1024 * 1024);
                        if (tooBig) {
                          showAlert('Файл больше 5 МБ', 'error');
                          event.target.value = '';
                          return;
                        }
                        setFiles(picked);
                      }}
                    />
                  </Button>
                  {files.length > 0 && (
                    <Typography sx={{ fontSize: 12, color: 'rgba(255,255,255,0.55)', mt: 0.5 }}>
                      {files.map((file) => file.name).join(', ')}
                    </Typography>
                  )}
                </Box>
                <Box>
                  <Button
                    type="submit"
                    disabled={isSubmitting || !canSubmit}
                    variant="contained"
                    sx={{ textTransform: 'none', bgcolor: '#6d5dfb', '&:hover': { bgcolor: '#8e7bff' } }}
                  >
                    {isSubmitting ? 'Отправка...' : 'Отправить'}
                  </Button>
                </Box>
              </Box>

              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Typography sx={{ fontSize: 15, fontWeight: 700, color: '#fff' }}>Мои вопросы</Typography>
                  <Chip size="small" label={tickets.length} sx={{ color: 'rgba(255,255,255,0.75)', height: 22 }} />
                </Box>
                {tickets.length === 0 ? (
                  <Typography sx={{ fontSize: 13, color: 'rgba(255,255,255,0.45)' }}>Пока нет обращений</Typography>
                ) : (
                  tickets.map((ticket) => (
                    <Box
                      key={ticket.id}
                      id={`support-ticket-${ticket.id}`}
                      onClick={() => setActiveId(ticket.id)}
                      sx={{
                        p: 1.25,
                        borderRadius: 1,
                        cursor: 'pointer',
                        bgcolor: 'rgba(0,0,0,0.2)',
                        border: '1px solid',
                        borderColor: activeId === ticket.id ? 'rgba(142,123,255,0.45)' : 'rgba(255,255,255,0.06)',
                        boxShadow: activeId === ticket.id ? focusGlow : undefined,
                      }}
                    >
                      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                        <Chip size="small" label={statusLabel(ticket.status)} sx={{ color: '#fff' }} />
                        <Typography sx={{ fontSize: 14, color: '#fff', fontWeight: 600 }}>{ticket.subject}</Typography>
                      </Box>
                      <Typography sx={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', mt: 0.5 }}>
                        #{ticket.id} · {new Date(ticket.updatedAt).toLocaleString()}
                      </Typography>
                    </Box>
                  ))
                )}

                {active && (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, pt: 0.5 }}>
                    <Typography sx={{ fontSize: 15, fontWeight: 700, color: '#fff' }}>
                      #{active.id}: {active.subject}
                    </Typography>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, maxHeight: 280, overflow: 'auto' }}>
                      {active.messages.map((msg) => (
                        <Box
                          key={msg.id}
                          id={`support-message-${msg.id}`}
                          sx={{
                            p: 1.25,
                            borderRadius: 1,
                            bgcolor: msg.isStaff ? 'rgba(142,123,255,0.12)' : 'rgba(255,255,255,0.04)',
                            border: focusMessageId === msg.id ? focusBorder : '1px solid rgba(255,255,255,0.06)',
                            boxShadow: focusMessageId === msg.id ? focusGlow : undefined,
                          }}
                        >
                          <Typography sx={{ fontSize: 11, color: 'rgba(255,255,255,0.45)', mb: 0.5 }}>
                            {msg.isStaff ? 'Поддержка' : msg.authorNickname || 'Вы'} ·{' '}
                            {new Date(msg.createdAt).toLocaleString()}
                          </Typography>
                          <Typography sx={{ fontSize: 13, color: '#fff', whiteSpace: 'pre-wrap' }}>
                            {msg.body}
                          </Typography>
                        </Box>
                      ))}
                    </Box>
                    {active.attachments.length > 0 && (
                      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                        {active.attachments.map((file) => (
                          <Button
                            key={file.id}
                            onClick={() =>
                              openTicketAttachment('mine', active.id, file.id).catch(() =>
                                showAlert('Файл не открылся', 'error')
                              )
                            }
                            sx={{ textTransform: 'none', color: '#cfc5ff' }}
                          >
                            {file.fileName}
                          </Button>
                        ))}
                      </Box>
                    )}
                    {active.status !== 'closed' && active.status !== 'resolved' && (
                      <>
                        <TextField
                          label="Ответ"
                          value={reply}
                          onChange={(event) => setReply(event.target.value.slice(0, 4000))}
                          multiline
                          minRows={2}
                          sx={settingsFieldSx}
                          fullWidth
                        />
                        <Button
                          disabled={busyId === active.id || !reply.trim()}
                          onClick={() => handleReply(active.id)}
                          variant="outlined"
                          sx={{ textTransform: 'none', color: '#fff', alignSelf: 'flex-start' }}
                        >
                          Отправить ответ
                        </Button>
                      </>
                    )}
                  </Box>
                )}
              </Box>
            </>
          )}
        </Box>
      </ContainerBox>
      <ModalComponent
        open={openModal}
        setOpen={setOpenModal}
        initialTab={authTab}
        title="Войти или зарегистрироваться"
      />
    </Box>
  );
});
