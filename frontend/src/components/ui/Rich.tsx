import { Fragment } from 'react';
import { cn } from '@/lib/utils';

/**
 * Tarjima matnidagi oddiy belgilar: <b>qalin</b> va <g>oltin rang</g>.
 * Ichma-ich teglar qo'llab-quvvatlanmaydi (kerak ham emas).
 */
export function Rich({ text, goldClassName }: { text: string; goldClassName?: string }) {
  const parts: React.ReactNode[] = [];
  const re = /<(b|g)>(.*?)<\/\1>/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let i = 0;
  while ((match = re.exec(text)) !== null) {
    if (match.index > last) parts.push(<Fragment key={i++}>{text.slice(last, match.index)}</Fragment>);
    parts.push(
      match[1] === 'g' ? (
        <b key={i++} className={cn('text-gold', goldClassName)}>
          {match[2]}
        </b>
      ) : (
        <b key={i++}>{match[2]}</b>
      )
    );
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(<Fragment key={i++}>{text.slice(last)}</Fragment>);
  return <>{parts}</>;
}
