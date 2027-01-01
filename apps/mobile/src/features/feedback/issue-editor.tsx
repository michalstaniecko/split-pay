import { useLingui } from '@lingui/react/macro';
import {
  FEEDBACK_ISSUE_BODY_MAX_LENGTH,
  FEEDBACK_ISSUE_TITLE_MAX_LENGTH,
  type FeedbackIssueRequest,
  suggestedFeedbackIssue,
} from '@split-pay/shared';
import { useState } from 'react';
import { Text } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { TextInput } from '@/components/text-input';

/** The admin's last look at the public issue before it is created: title and body, both editable. */
export function IssueEditor({
  message,
  sending,
  failed,
  onSend,
  onCancel,
}: {
  message: string;
  sending: boolean;
  failed: boolean;
  onSend: (issue: FeedbackIssueRequest) => void;
  onCancel: () => void;
}) {
  const { t } = useLingui();
  const [issue, setIssue] = useState(() => suggestedFeedbackIssue(message));
  return (
    <>
      <Text style={styles.label}>{t`Tytuł issue`}</Text>
      <TextInput
        value={issue.title}
        onChangeText={(title) => setIssue({ ...issue, title })}
        accessibilityLabel={t`Tytuł issue`}
        maxLength={FEEDBACK_ISSUE_TITLE_MAX_LENGTH}
        style={styles.input}
      />
      <Text style={styles.label}>{t`Treść issue`}</Text>
      <TextInput
        value={issue.body}
        onChangeText={(body) => setIssue({ ...issue, body })}
        accessibilityLabel={t`Treść issue`}
        maxLength={FEEDBACK_ISSUE_BODY_MAX_LENGTH}
        multiline
        style={[styles.input, styles.body]}
      />
      <Text style={styles.label}>
        {t`Issue może być publiczne. Dopiszemy wersję aplikacji, ale nie autora. Usuń z treści dane osobowe.`}
      </Text>
      {failed ? (
        <Text style={styles.error}>
          {t`Nie udało się utworzyć issue. Sprawdź w GitHub, czy jednak nie powstało, i spróbuj ponownie.`}
        </Text>
      ) : null}
      <Button
        label={t`Utwórz issue`}
        disabled={!issue.title.trim() || !issue.body.trim()}
        loading={sending}
        onPress={() => onSend(issue)}
      />
      <Button variant="tertiary" label={t`Anuluj`} disabled={sending} onPress={onCancel} />
    </>
  );
}

const styles = StyleSheet.create((theme) => ({
  label: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  input: {
    minHeight: 48,
    paddingHorizontal: theme.space(3),
    paddingVertical: theme.space(2),
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.background,
    color: theme.colors.text,
    fontSize: theme.font.sizeMd,
  },
  body: {
    minHeight: 160,
    textAlign: 'auto',
    textAlignVertical: 'top',
  },
  error: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.negative,
  },
}));
