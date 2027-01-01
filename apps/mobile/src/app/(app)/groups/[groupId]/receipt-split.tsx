import { Redirect, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ReceiptSplitScreen } from '@/features/receipt-split/receipt-split-screen';
import { receiptSplitSession } from '@/features/receipt-split/receipt-split-session';
import { closeSheet } from '@/lib/close-sheet';

/** Amounts on the receipt photo, opened from the expense form, which hands over its state in `receiptSplitSession`. */
export default function ReceiptSplitRoute() {
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const [session] = useState(receiptSplitSession.get);
  if (session?.groupId !== groupId) return <Redirect href={{ pathname: '/groups/[groupId]', params: { groupId } }} />;
  return <ReceiptSplitScreen session={session} onClose={closeSheet} />;
}
