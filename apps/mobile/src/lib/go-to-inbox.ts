import { router } from 'expo-router';

/** Back to the inbox: after leaving or deleting a group, or when it is gone (removed from it, deleted). */
export function goToInbox() {
  if (router.canDismiss()) router.dismissAll();
  else router.replace('/');
}
