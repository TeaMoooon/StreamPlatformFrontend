import { FC, JSX, useEffect, useMemo } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Box, Button, Typography } from '@mui/material';
import { appLayout } from '../../layout/index';
import { useAppSelector } from '../../hooks/redux';
import { AppDispatch } from '../../store/store';
import { fetchUserOnlineStreams } from '../../store/actions/StreamsActions';
import { SectionListVideo } from '../../components/sectionListVideo/SectionListVideo';
import { ContainerBox } from '../../components/StylesComponents';
import { PaginationComponent } from '../../components/ui/pagination/PaginationComponent';
import { ContentWrapperSwitch } from '../../components/сontentWrapperSwitch/ContentWrapperSwitch';
import { useSidebarPanel } from '../../context/SidebarPanelContext';
import { useDocumentVisible } from '../../hooks/useDocumentVisible';
import { usePageMeta } from '../../hooks/usePageMeta';
import { BRAND_DESCRIPTION, BRAND_TITLE_HOME } from '../../constants/brand';

const HOME_STREAMS_POLL_MS = 30_000;
const HOME_PAGE_SIZE = 25;

export const MainPage: FC = appLayout((): JSX.Element => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const documentVisible = useDocumentVisible();
  const {
    streams: sidebarStreams,
    streamsTotal: sidebarTotal,
    streamsLoading: sidebarLoading,
    streamsError: sidebarError,
  } = useSidebarPanel();
  const categoryIdParam = searchParams.get('category');
  const tag = searchParams.get('tag');
  const categoryId = categoryIdParam ? Number(categoryIdParam) : null;
  const activeCategoryId = categoryId && Number.isFinite(categoryId) && categoryId > 0 ? categoryId : null;
  const useSharedCatalog = !activeCategoryId && !tag;

  usePageMeta(BRAND_TITLE_HOME, BRAND_DESCRIPTION);

  const { data, isLoading, isError } = useAppSelector((state) => state.streams);
  const reduxStreams = Array.isArray(data?.streams) ? data!.streams : [];
  const { page = 1, pageSize = HOME_PAGE_SIZE, totalStreams = 0 } = data ?? {};
  const streams = useSharedCatalog && page === 1 ? sidebarStreams : reduxStreams;
  const loading = useSharedCatalog && page === 1 ? sidebarLoading : isLoading;
  const error = useSharedCatalog && page === 1 ? sidebarError : isError;
  const catalogTotal = useSharedCatalog && page === 1 ? sidebarTotal : totalStreams;
  const pageCount = Math.max(1, Math.ceil(catalogTotal / pageSize));
  const categoryLabel = useMemo(
    () => streams.find((s) => s.categoryId === activeCategoryId)?.categoryName || null,
    [streams, activeCategoryId]
  );

  useEffect(() => {
    if (useSharedCatalog && page === 1) return;
    dispatch(fetchUserOnlineStreams(page, HOME_PAGE_SIZE, { categoryId: activeCategoryId, tag }));
  }, [dispatch, page, activeCategoryId, tag, useSharedCatalog]);

  useEffect(() => {
    if (!documentVisible) return;
    if (useSharedCatalog && page === 1) return;
    const timer = window.setInterval(() => {
      dispatch(fetchUserOnlineStreams(page, HOME_PAGE_SIZE, { silent: true, categoryId: activeCategoryId, tag }));
    }, HOME_STREAMS_POLL_MS);
    return () => window.clearInterval(timer);
  }, [dispatch, page, activeCategoryId, tag, documentVisible, useSharedCatalog]);

  const emptyText = activeCategoryId
    ? 'В этой категории сейчас нет Live стримов'
    : tag
      ? 'По этому тегу сейчас нет Live стримов'
      : 'Пока нет Live стримов';

  return (
    <Box sx={{ display: 'flex', width: '100%', height: '100%' }} className="page">
      <ContainerBox>
        <Typography
          component="h1"
          sx={{
            position: 'absolute',
            width: '1px',
            height: '1px',
            padding: 0,
            margin: '-1px',
            overflow: 'hidden',
            clip: 'rect(0, 0, 0, 0)',
            whiteSpace: 'nowrap',
            border: 0,
          }}
        >
          Прямые эфиры на Стримено
        </Typography>
        {activeCategoryId && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5, flexWrap: 'wrap' }}>
            <Typography sx={{ fontSize: 15, fontWeight: 700, color: '#fff' }}>
              Категория{categoryLabel ? `: ${categoryLabel}` : ` #${activeCategoryId}`}
            </Typography>
            <Button
              size="small"
              onClick={() => navigate('/')}
              sx={{ textTransform: 'none', color: 'rgba(255,255,255,0.7)' }}
            >
              Сбросить
            </Button>
          </Box>
        )}
        {tag && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5, flexWrap: 'wrap' }}>
            <Typography sx={{ fontSize: 15, fontWeight: 700, color: '#fff' }}>Тег: {tag}</Typography>
            <Button
              size="small"
              onClick={() => navigate('/')}
              sx={{ textTransform: 'none', color: 'rgba(255,255,255,0.7)' }}
            >
              Сбросить
            </Button>
          </Box>
        )}
        <ContentWrapperSwitch
          isLoading={loading}
          isError={error}
          data={streams}
          text={emptyText}
          onRetry={() => dispatch(fetchUserOnlineStreams(page, HOME_PAGE_SIZE, { categoryId: activeCategoryId, tag }))}
        >
          <SectionListVideo list={streams} />
        </ContentWrapperSwitch>
        {streams.length > 0 && pageCount > 1 && (
          <PaginationComponent
            isSmall={false}
            count={pageCount}
            pageCurrent={page}
            functionDispatch={(nextPage) =>
              dispatch(fetchUserOnlineStreams(nextPage, HOME_PAGE_SIZE, { categoryId: activeCategoryId, tag }))
            }
          />
        )}
      </ContainerBox>
    </Box>
  );
});
