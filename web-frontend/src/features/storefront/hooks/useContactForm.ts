import { useRef, useState, type FormEvent } from 'react';
import { buildMailtoLink, EMPTY_CONTACT, validateContact, type ContactErrors, type ContactValues } from '../utils/contact';

function openInBrowser(href: string) {
  window.location.href = href;
}

/**
 * State and submit flow of the contact form. The functional API has no contact endpoint, so the form does
 * not send anything to a server: a valid request opens the visitor's mail client (`openLink`) with the
 * message written, clears the fields and shows that result ("your mail app is open, press Send there").
 * An invalid one keeps the values and reports each error.
 * Duplicate submits: `openedRef` lets a request open the mail client only once, even with a double click,
 * until the visitor chooses to write another message.
 */
export function useContactForm(openLink: (href: string) => void = openInBrowser) {
  const [values, setValues] = useState<ContactValues>(EMPTY_CONTACT);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [sent, setSent] = useState(false);
  const openedRef = useRef(false);

  const update = (field: keyof ContactValues, value: string) => {
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (openedRef.current) return;
    const validationErrors = validateContact(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;
    openedRef.current = true;
    openLink(buildMailtoLink(values));
    setSent(true);
    setValues(EMPTY_CONTACT);
  };

  const writeAnother = () => {
    openedRef.current = false;
    setSent(false);
  };

  return { values, errors, sent, update, submit, writeAnother };
}
