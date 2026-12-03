import StatusBadge from '../../../shared/components/StatusBadge';
import { ROLE_COLORS, ROLE_LABELS } from '../../../shared/constants/roles';
import { ACTIVE_STATUS_APPEARANCE } from '../../../shared/constants/transactionStatus';
import { getInitials } from '../../../shared/utils/format';
import type { Person } from '../types/person.types';
import styles from '../../../shared/styles/AdminPage.module.css';

interface PersonsTableProps {
  persons: Person[];
  onEdit: (person: Person) => void;
  onToggleStatus: (person: Person) => void;
}

export default function PersonsTable({ persons, onEdit, onToggleStatus }: PersonsTableProps) {
  return (
    <div className={styles.tableScroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Persona</th>
            <th scope="col">Documento</th>
            <th scope="col">Teléfono</th>
            <th scope="col">Rol</th>
            <th scope="col">Estado</th>
            <th scope="col">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {persons.map((person) => {
            const roleColor = ROLE_COLORS[person.role];
            const fullName = `${person.firstNames} ${person.lastNames}`.trim();
            return (
              <tr key={person.id} className={person.status ? '' : styles.inactive}>
                <td>
                  <div className={styles.nameCell}>
                    <div className={styles.avatar} style={{ background: `${roleColor}22`, color: roleColor }} aria-hidden="true">
                      {getInitials(person.firstNames, person.lastNames)}
                    </div>
                    <div>
                      <div className={styles.name}>{fullName}</div>
                      <div className={styles.subtext}>{person.email}</div>
                    </div>
                  </div>
                </td>
                <td className={styles.nowrap}>{person.documentType} · {person.documentNumber}</td>
                <td>{person.phone}</td>
                <td>
                  <span className={styles.tag} style={{ background: `${roleColor}18`, color: roleColor, borderColor: `${roleColor}55` }}>
                    {ROLE_LABELS[person.role]}
                  </span>
                </td>
                <td>
                  <StatusBadge appearance={person.status ? ACTIVE_STATUS_APPEARANCE.active : ACTIVE_STATUS_APPEARANCE.inactive} />
                </td>
                <td>
                  <div className={styles.actions}>
                    <button type="button" className={styles.btnIcon} onClick={() => onEdit(person)}
                      aria-label={`Editar a ${fullName}`} title="Editar">
                      <span aria-hidden="true">✏️</span>
                    </button>
                    <button
                      type="button"
                      className={`${styles.btnIcon} ${person.status ? styles.btnIconDanger : styles.btnIconRestore}`}
                      onClick={() => onToggleStatus(person)}
                      aria-label={`${person.status ? 'Desactivar' : 'Restaurar'} a ${fullName}`}
                      title={person.status ? 'Desactivar' : 'Restaurar'}
                    >
                      <span aria-hidden="true">{person.status ? '🔴' : '🔁'}</span>
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
