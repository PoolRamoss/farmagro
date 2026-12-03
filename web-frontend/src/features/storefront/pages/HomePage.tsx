import { Link } from 'react-router-dom';
import { PRODUCT_CATEGORIES } from '../../../shared/constants/productCategories';
import { ROUTES } from '../../../shared/constants/routes';
import ContactForm from '../components/ContactForm';
import { STORE_CONTACT } from '../constants/storeContact';
import styles from './HomePage.module.css';

const CATEGORY_ICONS: Record<string, string> = {
  Herbicides: '🌿',
  Insecticides: '🦗',
  Fungicides: '🍄',
  Fertilizers: '🌱',
  Acaricides: '🕷️',
  Nematicides: '🐛',
  Rodenticides: '🐀',
  Biostimulants: '⚡',
};

const TRUST_ITEMS = [
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
      </svg>
    ),
    title: 'Certificados SENASA',
    desc: 'Todos nuestros productos cuentan con registro y certificación oficial del organismo peruano.',
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10"/>
        <path d="M12 6v6l4 2"/>
      </svg>
    ),
    title: 'Entrega en 24–48h',
    desc: 'Despacho rápido a las principales ciudades del Perú: Lima, Arequipa, Trujillo y más.',
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
        <circle cx="9" cy="7" r="4"/>
        <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>
      </svg>
    ),
    title: 'Asesoría Agronómica',
    desc: 'Nuestro equipo de ingenieros agrónomos te orienta para elegir el producto correcto.',
  },
];

const BUSINESS_PILLARS = [
  {
    icon: '🧪',
    title: 'Insumos Agroquímicos',
    desc: 'Herbicidas, fungicidas, insecticidas, acaricidas y bioestimulantes certificados por SENASA para maximizar el rendimiento y sanidad de tus cultivos.',
  },
  {
    icon: '🦺',
    title: 'Indumentaria & EPP Agrícola',
    desc: 'Trajes de protección química, mamelucos Tyvek, respiradores y máscaras con filtros para vapores orgánicos, guantes de nitrilo y botas de campo.',
  },
  {
    icon: '⚙️',
    title: 'Accesorios y Equipamiento',
    desc: 'Mochilas pulverizadoras manuales y motorizadas, boquillas antideriva, medidores de pH/EC, balanzas de precisión y equipos de dosificación.',
  },
  {
    icon: '🌾',
    title: 'Asesoría Técnica en Campo',
    desc: 'Acompañamiento especializado por ingenieros agrónomos para formulación de mezclas, calendarios fitosanitarios y planes de nutrición vegetal.',
  },
];

export default function HomePage() {
  return (
    <div className={styles.page}>

      {/* ── HERO SPLIT 50/50 ──────────────────────────────────── */}
      <section className={styles.hero}>
        {/* Left panel — dark editorial */}
        <div className={styles.heroLeft}>
          <span className={styles.heroEyebrow}>FARMAGRO S.A. · Temporada 2025</span>
          <h1 className={styles.heroTitle}>
            La tierra que<br />
            <em>siembras merece</em><br />
            lo mejor
          </h1>
          <p className={styles.heroSub}>
            Herbicidas, fertilizantes, indumentaria de protección y equipos agrícolas.
            Respaldados por SENASA con asesoría agronómica profesional.
          </p>
          <div className={styles.heroCta}>
            <Link to={ROUTES.catalog} className={styles.btnFilled}>
              Ver catálogo
            </Link>
            <a href="#contacto" className={styles.btnOutlined}>
              Asesoría y contacto
            </a>
          </div>

          {/* Quick stats */}
          <div className={styles.heroStats}>
            <div className={styles.heroStat}>
              <span className={styles.heroStatNum}>+500</span>
              <span className={styles.heroStatLabel}>Productos</span>
            </div>
            <div className={styles.heroStatDivider} />
            <div className={styles.heroStat}>
              <span className={styles.heroStatNum}>15+</span>
              <span className={styles.heroStatLabel}>Años en el mercado</span>
            </div>
            <div className={styles.heroStatDivider} />
            <div className={styles.heroStat}>
              <span className={styles.heroStatNum}>24h</span>
              <span className={styles.heroStatLabel}>Despacho rápido</span>
            </div>
          </div>
        </div>

        {/* Right panel — full-bleed field image */}
        <div className={styles.heroRight}>
          <img
            src="https://images.unsplash.com/photo-1500937386664-56d1dfef3854?q=80&w=1400&auto=format&fit=crop"
            alt="Campo de cultivo peruano"
            className={styles.heroImage}
          />
          {/* Floating badge over the image */}
          <div className={styles.heroBadge}>
            <span className={styles.heroBadgeNum}>15%</span>
            <span className={styles.heroBadgeLabel}>Off en temporada<br />de siembra</span>
          </div>
        </div>
      </section>

      {/* ── CATEGORIES — filter pills ─────────────────────────── */}
      <section className={styles.categoriesSection}>
        <div className={styles.sectionHeader}>
          <span className={styles.sectionEyebrow}>Nuestro catálogo</span>
          <h2 className={styles.sectionTitle}>
            Encuentra lo que<br />tu cultivo necesita —
          </h2>
        </div>

        <div className={styles.categoriesGrid}>
          {PRODUCT_CATEGORIES.map((category) => (
            <Link
              key={category.value}
              to={`${ROUTES.catalog}?category=${encodeURIComponent(category.value)}`}
              className={styles.categoryCard}
            >
              <span className={styles.categoryIcon} aria-hidden="true">{CATEGORY_ICONS[category.value]}</span>
              <span className={styles.categoryLabel}>{category.label}</span>
            </Link>
          ))}
        </div>

        <div className={styles.categoriesCta}>
          <Link to={ROUTES.catalog} className={styles.btnGhost}>
            Ver todo el catálogo →
          </Link>
        </div>
      </section>

      {/* ── ABOUT SECTION ─────────────────────────── */}
      <section id="nosotros" className={styles.aboutSection}>
        <div className={styles.aboutInner}>
          <div className={styles.aboutHeader}>
            <span className={styles.aboutEyebrow}>Conócenos · Farmagro S.A.</span>
            <h2 className={styles.aboutTitle}>
              Aliados estratégicos para la <em>productividad y sanidad</em> del agro peruano
            </h2>
            <p className={styles.aboutSub}>
              En <strong>Farmagro</strong> nos dedicamos a proveer soluciones integrales para el sector agrícola.
              Nuestro fin es abastecer a agricultores, cooperativas y empresas agroindustriales con insumos químicos
              de alta efectividad, equipamiento de aplicación, indumentaria de seguridad certificada y asesoría agronómica
              personalizada en cada etapa del cultivo.
            </p>
          </div>

          {/* Four-pillar grid */}
          <div className={styles.aboutGrid}>
            {BUSINESS_PILLARS.map((pillar) => (
              <div key={pillar.title} className={styles.aboutCard}>
                <div className={styles.aboutCardIcon} aria-hidden="true">{pillar.icon}</div>
                <h3 className={styles.aboutCardTitle}>{pillar.title}</h3>
                <p className={styles.aboutCardText}>{pillar.desc}</p>
              </div>
            ))}
          </div>

          {/* Physical store block + Google Maps */}
          <div className={styles.aboutLocationGrid}>
            <div className={styles.locationInfo}>
              <span className={`${styles.aboutEyebrow} ${styles.aboutEyebrowAccent}`}>
                Sede y Punto de Atención Presencial
              </span>
              <h3 className={styles.locationTitle}>
                Visita nuestras instalaciones y almacén central
              </h3>
              <p className={styles.locationDesc}>
                Puedes visitarnos directamente para realizar retiros de pedidos, recibir asesoría
                técnica en mostrador de parte de nuestros especialistas y conocer nuestro catálogo de
                herramientas e indumentaria.
              </p>

              <div className={styles.locationDetails}>
                <div className={styles.locationItem}>
                  <span aria-hidden="true">📍</span>
                  <div>
                    <strong>Dirección:</strong> Jirón Real 120, Mala, Cañete, Lima, Perú
                    <br />
                    <a
                      href={STORE_CONTACT.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.mapLink}
                    >
                      Abrir en Google Maps ↗
                    </a>
                  </div>
                </div>
                <div className={styles.locationItem}>
                  <span aria-hidden="true">🕒</span>
                  <div>
                    <strong>Horario:</strong> Lunes a Sábado: 7:30 AM – 6:30 PM | Domingos: 8:00 AM – 1:00 PM
                  </div>
                </div>
                <div className={styles.locationItem}>
                  <span aria-hidden="true">📞</span>
                  <div>
                    <strong>Teléfono / WhatsApp:</strong> {STORE_CONTACT.phoneDisplay}
                  </div>
                </div>
              </div>
            </div>

            <div className={styles.mapWrapper}>
              <iframe
                title="Ubicación Farmagro - Jirón Real 120, Mala"
                src={STORE_CONTACT.mapsEmbedUrl}
                width="100%"
                height="340"
                className={styles.mapFrame}
                allowFullScreen={false}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ── DARK BANNER — trust ─────────────────────────── */}
      <section className={styles.trustSection}>
        <div className={styles.trustInner}>
          <div className={styles.trustHeading}>
            <span className={styles.trustEyebrow}>Por qué elegir Farmagro</span>
            <h2 className={styles.trustTitle}>
              Más de 15 años<br />
              <em>cuidando el campo peruano</em>
            </h2>
          </div>

          <div className={styles.trustGrid}>
            {TRUST_ITEMS.map((item) => (
              <div key={item.title} className={styles.trustCard}>
                <div className={styles.trustIcon} aria-hidden="true">{item.icon}</div>
                <h3 className={styles.trustCardTitle}>{item.title}</h3>
                <p className={styles.trustCardDesc}>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CONTACT SECTION ─────────────────────────────────── */}
      <section id="contacto" className={styles.contactSection}>
        <div className={styles.contactInner}>
          <div className={styles.contactHeader}>
            <span className={styles.contactEyebrow}>Atención Directa & Cotizaciones</span>
            <h2 className={styles.contactTitle}>Ponte en contacto con nuestro equipo</h2>
            <p className={styles.contactSub}>
              ¿Necesitas una cotización por volumen, asesoría técnica fitosanitaria o información sobre despachos?
              Escríbenos o llámanos directamente.
            </p>
          </div>

          <div className={styles.contactGrid}>
            {/* Direct contact cards */}
            <div className={styles.contactCards}>
              <div className={styles.contactCard}>
                <span className={styles.contactCardIcon} aria-hidden="true">📞</span>
                <div className={styles.contactCardContent}>
                  <span className={styles.contactCardLabel}>Llámanos o escríbenos</span>
                  <a href={`tel:${STORE_CONTACT.phoneE164}`} className={styles.contactCardValue}>
                    {STORE_CONTACT.phoneDisplay}
                  </a>
                  <span className={styles.contactCardNote}>Atención rápida de Lunes a Sábado</span>
                </div>
              </div>

              <div className={styles.contactCard}>
                <span className={styles.contactCardIcon} aria-hidden="true">✉️</span>
                <div className={styles.contactCardContent}>
                  <span className={styles.contactCardLabel}>Correo electrónico</span>
                  <a href={`mailto:${STORE_CONTACT.email}`} className={styles.contactCardValue}>
                    {STORE_CONTACT.email}
                  </a>
                  <a href={`mailto:${STORE_CONTACT.salesEmail}`} className={`${styles.contactCardValue} ${styles.contactCardValueSecondary}`}>
                    {STORE_CONTACT.salesEmail}
                  </a>
                </div>
              </div>

              <div className={styles.contactCard}>
                <span className={styles.contactCardIcon} aria-hidden="true">🏢</span>
                <div className={styles.contactCardContent}>
                  <span className={styles.contactCardLabel}>Local comercial</span>
                  <a
                    href={STORE_CONTACT.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${styles.contactCardValue} ${styles.contactCardValueSmall}`}
                  >
                    Jirón Real 120, Mala, Cañete, Lima, Perú ↗
                  </a>
                  <span className={styles.contactCardNote}>Atención al público y retiro de almacén</span>
                </div>
              </div>

              <a
                href={STORE_CONTACT.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.btnWhatsapp}
              >
                <span aria-hidden="true">💬</span> Chatear por WhatsApp ({STORE_CONTACT.phoneDisplay})
              </a>
            </div>

            {/* Contact form */}
            <div className={styles.contactFormCard}>
              <ContactForm />
            </div>
          </div>
        </div>
      </section>

      {/* ── FINAL CTA — field banner ─────────────────────────── */}
      <section className={styles.ctaSection}>
        <div className={styles.ctaImageWrapper}>
          <img
            src="https://images.unsplash.com/photo-1595841696677-6489ff3f8cd1?q=80&w=1600&auto=format&fit=crop"
            alt="Agricultor en campo peruano"
            className={styles.ctaImage}
          />
          <div className={styles.ctaOverlay} />
        </div>
        <div className={styles.ctaContent}>
          <span className={styles.ctaEyebrow}>¿Listo para la cosecha?</span>
          <h2 className={styles.ctaTitle}>
            Empieza tu pedido<br />
            <em>hoy mismo</em>
          </h2>
          <div className={styles.ctaButtons}>
            <Link to={ROUTES.catalog} className={styles.btnFilledLight}>
              Comprar ahora
            </Link>
            <Link to={ROUTES.register} className={styles.btnOutlinedLight}>
              Crear cuenta
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}

