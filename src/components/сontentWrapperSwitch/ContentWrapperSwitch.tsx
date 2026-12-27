import { Loader } from '../ui/loader/Loader';
import { EmptyBlock, ErrorBlock } from '../helperBlock/HelperBlock';

interface IContentWrapperSwitchProps {
  isLoading: boolean;
  isError: string | boolean | null;
  data: any[];
  children: React.ReactNode;
  onRetry: () => void;
  text: string;
  notFound?: React.ReactNode;
}

export const ContentWrapperSwitch = ({
  isLoading,
  isError,
  data,
  children,
  onRetry,
  text,
  notFound,
}: IContentWrapperSwitchProps) => {
  if (isLoading) return <Loader />;

  if (isError === 'CHANNEL_NOT_FOUND' || isError === 'NOT_FOUND') {
    return <>{notFound}</>;
  }

  if (isError) return <ErrorBlock error={isError} onRetry={onRetry} />;

  if (!Array.isArray(data) || data.length === 0) {
    return <EmptyBlock text={text} />;
  }
  return <>{children}</>;
};
