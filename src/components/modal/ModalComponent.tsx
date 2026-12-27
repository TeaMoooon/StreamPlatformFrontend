import { memo, useState, useEffect } from 'react';
// components
import { FormLogin } from '../formLogin/FormLogin';
import { FormAuth } from '../formRegistr/FormRegistr';
import { TabsComponent } from '../ui/tabs/TabsComponent';
// mui
import Modal from '@mui/material/Modal';
import IconButton from '@mui/material/IconButton';
import CloseIcon from '@mui/icons-material/Close';
// style
import { StyledTitleModal } from '../StylesComponents';
import { StyleModalBody, StyleModalContent, StyleModalHeader } from './StyledModal';

export const ModalComponent = memo(
  ({
    title,
    open,
    setOpen,
    initialTab = 0,
  }: {
    title: string;
    open: boolean;
    setOpen: (open: boolean) => void;
    /** 0 = Вход, 1 = Регистрация */
    initialTab?: number;
  }) => {
    const handleClose = () => setOpen(false);
    const [message, setMessage] = useState<null | string>(null);

    useEffect(() => {
      if (open) {
        setMessage(null);
      }
    }, [open]);

    return (
      <Modal
        open={open}
        onClose={handleClose}
        aria-labelledby="modal-modal-title"
        aria-describedby="modal-modal-description"
        sx={{
          '& .MuiModal-backdrop': {
            backgroundColor: 'var(--modal-background)',
          },
        }}
      >
        <StyleModalContent role="dialog" aria-modal="true" aria-labelledby="modal-modal-title">
          <StyleModalHeader>
            <StyledTitleModal id="modal-modal-title">{title}</StyledTitleModal>
            <IconButton
              aria-label="Закрыть"
              onClick={handleClose}
              size="small"
              sx={{
                color: 'rgba(255,255,255,0.7)',
                mt: '-2px',
                mr: '-4px',
                flexShrink: 0,
                '&:hover': { color: '#fff', bgcolor: 'rgba(255,255,255,0.06)' },
              }}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          </StyleModalHeader>
          {message !== null && message}
          {/* key remounts tabs so initialTab applies each open */}
          {open && (
            <StyleModalBody id="modal-modal-description">
              <TabsComponent
                key={initialTab}
                initialTab={initialTab}
                propsChild={[
                  <FormLogin handleClose={handleClose} setMessage={setMessage} />,
                  <FormAuth handleClose={handleClose} setMessage={setMessage} />,
                ]}
                propTabsTitle={['Вход', 'Регистрация']}
              />
            </StyleModalBody>
          )}
        </StyleModalContent>
      </Modal>
    );
  }
);
