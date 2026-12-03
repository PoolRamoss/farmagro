import { useContactForm } from '../hooks/useContactForm';
import { CONTACT_EMAIL, CONTACT_TOPICS, type ContactValues } from '../utils/contact';
import styles from '../pages/HomePage.module.css';

/**
 * Contact form view. The validation rules and the `mailto:` link live in
 * `utils/contact`; the form state and the submit flow live in `useContactForm`.
 * There is no contact endpoint in the API, so the button and the confirmation say what really happens:
 * the visitor's mail app opens with the message, and the visitor sends it from there.
 */
export default function ContactForm() {
  const { values, errors, sent, update, submit, writeAnother } = useContactForm();

  const fieldProps = (field: keyof ContactValues) => ({
    id: `contact-${field}`,
    'aria-invalid': Boolean(errors[field]),
    'aria-describedby': errors[field] ? `contact-${field}-error` : undefined,
  });

  const errorFor = (field: keyof ContactValues) =>
    errors[field] && <span id={`contact-${field}-error`} className={styles.formError} role="alert">{errors[field]}</span>;

  if (sent) {
    return (
      <div className={styles.successBox} role="status">
        <span aria-hidden="true">✅</span>
        <div>
          <strong>Abrimos tu correo con el mensaje listo</strong>
          <p>
            Tu aplicación de correo se abrió con la consulta ya escrita. Para que nos llegue, pulsa «Enviar» en ella.
            Si no se abrió, escríbenos a {CONTACT_EMAIL}.
          </p>
          <button type="button" className={styles.btnSubmit} onClick={writeAnother}>Escribir otro mensaje</button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className={styles.contactForm} noValidate>
      <div className={styles.formRow}>
        <div className={styles.formGroup}>
          <label htmlFor="contact-fullName" className={styles.formLabel}>Nombre completo *</label>
          <input {...fieldProps('fullName')} type="text" autoComplete="name" placeholder="Ej. Juan Pérez"
            value={values.fullName} onChange={(event) => update('fullName', event.target.value)} className={styles.formInput} />
          {errorFor('fullName')}
        </div>
        <div className={styles.formGroup}>
          <label htmlFor="contact-phone" className={styles.formLabel}>Teléfono / celular *</label>
          <input {...fieldProps('phone')} type="tel" autoComplete="tel" inputMode="numeric" placeholder="Ej. 988123456"
            value={values.phone} onChange={(event) => update('phone', event.target.value)} className={styles.formInput} />
          {errorFor('phone')}
        </div>
      </div>

      <div className={styles.formRow}>
        <div className={styles.formGroup}>
          <label htmlFor="contact-email" className={styles.formLabel}>Correo electrónico</label>
          <input {...fieldProps('email')} type="email" autoComplete="email" placeholder="ejemplo@correo.com"
            value={values.email} onChange={(event) => update('email', event.target.value)} className={styles.formInput} />
          {errorFor('email')}
        </div>
        <div className={styles.formGroup}>
          <label htmlFor="contact-topic" className={styles.formLabel}>Tipo de consulta *</label>
          <select id="contact-topic" value={values.topic} onChange={(event) => update('topic', event.target.value)}
            className={styles.formSelect}>
            {CONTACT_TOPICS.map((topic) => <option key={topic.value} value={topic.value}>{topic.label}</option>)}
          </select>
        </div>
      </div>

      <div className={styles.formGroup}>
        <label htmlFor="contact-message" className={styles.formLabel}>Mensaje o requerimiento *</label>
        <textarea {...fieldProps('message')} rows={4} placeholder="Describe el cultivo, área o productos que requieres..."
          value={values.message} onChange={(event) => update('message', event.target.value)} className={styles.formTextarea} />
        {errorFor('message')}
      </div>

      <button type="submit" className={styles.btnSubmit}>Abrir mi correo con el mensaje →</button>
    </form>
  );
}
