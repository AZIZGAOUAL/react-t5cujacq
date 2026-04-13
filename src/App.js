import React, { useEffect, useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';

const COMPANY = {
  siteName: 'Sanguia Jobs Plus',
  appName: 'Diwal Cargo',
  whatsappDisplay: '+224 621 54 12 11',
  whatsappNumber: '224621541211',
  email: 'azizdiogo45@gmail.com',
  route: 'Chine → Guinée',
  defaultPassword: 'Aziz45diogo',
};

const STORAGE_KEYS = {
  auth: 'sjp_auth',
  password: 'sjp_password',
  clients: 'sjp_clients',
  shipments: 'sjp_shipments',
};

const DEFAULT_CLIENTS = [
  {
    id: 1,
    name: 'Mamadou Bah',
    phone: '622 00 11 22',
    email: '',
    address: 'Conakry',
    note: 'Client régulier',
    createdAt: '2026-04-13',
  },
  {
    id: 2,
    name: 'Aissatou Diallo',
    phone: '624 98 76 54',
    email: '',
    address: 'Matoto',
    note: 'Livraison express',
    createdAt: '2026-04-13',
  },
];

const DEFAULT_SHIPMENTS = [
  {
    id: 1,
    clientName: 'Mamadou Bah',
    clientPhone: '622 00 11 22',
    qty: 12,
    kg: 85,
    unitPrice: 32000,
    status: 'En transit',
    date: '2026-04-13',
  },
  {
    id: 2,
    clientName: 'Aissatou Diallo',
    clientPhone: '624 98 76 54',
    qty: 5,
    kg: 32,
    unitPrice: 30000,
    status: 'Livré',
    date: '2026-04-13',
  },
];

function readJSON(key, fallback) {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function readText(key, fallback) {
  if (typeof window === 'undefined') return fallback;
  return window.localStorage.getItem(key) || fallback;
}

function sanitizePhone(phone) {
  return String(phone || '').replace(/[^\d]/g, '');
}

function formatGNF(value) {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'GNF',
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

function shipmentTotal(shipment) {
  return Number(shipment.kg || 0) * Number(shipment.unitPrice || 0);
}

function AppButton({
  children,
  onClick,
  variant = 'primary',
  type = 'button',
}) {
  const styles = {
    primary: {
      background: '#0f172a',
      color: 'white',
      border: '1px solid #0f172a',
    },
    secondary: {
      background: 'white',
      color: '#0f172a',
      border: '1px solid #cbd5e1',
    },
    danger: {
      background: '#dc2626',
      color: 'white',
      border: '1px solid #dc2626',
    },
  };

  return (
    <button
      type={type}
      onClick={onClick}
      style={{
        padding: '12px 16px',
        borderRadius: 14,
        cursor: 'pointer',
        fontWeight: 600,
        ...styles[variant],
      }}
    >
      {children}
    </button>
  );
}

function AppInput({ label, ...props }) {
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      {label ? (
        <label style={{ fontSize: 14, fontWeight: 600 }}>{label}</label>
      ) : null}
      <input
        {...props}
        style={{
          width: '100%',
          padding: '12px 14px',
          borderRadius: 14,
          border: '1px solid #cbd5e1',
          outline: 'none',
          fontSize: 14,
          boxSizing: 'border-box',
        }}
      />
    </div>
  );
}

function StatCard({ label, value }) {
  return (
    <div
      style={{
        background: 'white',
        border: '1px solid #e2e8f0',
        borderRadius: 24,
        padding: 20,
        boxShadow: '0 2px 8px rgba(15,23,42,0.05)',
      }}
    >
      <div style={{ color: '#64748b', fontSize: 14, marginBottom: 8 }}>
        {label}
      </div>
      <div style={{ fontSize: 28, fontWeight: 700 }}>{value}</div>
    </div>
  );
}

function SectionCard({ title, children, right }) {
  return (
    <div
      style={{
        background: 'white',
        border: '1px solid #e2e8f0',
        borderRadius: 24,
        padding: 20,
        boxShadow: '0 2px 8px rgba(15,23,42,0.05)',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          marginBottom: 16,
          flexWrap: 'wrap',
        }}
      >
        <h3 style={{ margin: 0, fontSize: 22 }}>{title}</h3>
        {right}
      </div>
      {children}
    </div>
  );
}

function Table({ columns, rows, renderRow }) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <table
        style={{ width: '100%', borderCollapse: 'collapse', minWidth: 900 }}
      >
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={col}
                style={{
                  textAlign: 'left',
                  padding: '12px 10px',
                  borderBottom: '1px solid #e2e8f0',
                  color: '#475569',
                  fontSize: 14,
                }}
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{rows.map(renderRow)}</tbody>
      </table>
    </div>
  );
}

export default function SanguiaJobsPlusCargoApp() {
  const [page, setPage] = useState('home');
  const [password, setPassword] = useState(() =>
    readText(STORAGE_KEYS.password, COMPANY.defaultPassword)
  );
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [clients, setClients] = useState(() =>
    readJSON(STORAGE_KEYS.clients, DEFAULT_CLIENTS)
  );
  const [shipments, setShipments] = useState(() =>
    readJSON(STORAGE_KEYS.shipments, DEFAULT_SHIPMENTS)
  );
  const [clientSearch, setClientSearch] = useState('');
  const [showPasswordBox, setShowPasswordBox] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');

  const [clientForm, setClientForm] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    note: '',
  });

  const [shipmentForm, setShipmentForm] = useState({
    clientName: '',
    clientPhone: '',
    qty: '',
    kg: '',
    unitPrice: '',
    status: 'En attente',
    date: new Date().toISOString().slice(0, 10),
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(STORAGE_KEYS.password, password);
  }, [password]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(STORAGE_KEYS.clients, JSON.stringify(clients));
  }, [clients]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(
      STORAGE_KEYS.shipments,
      JSON.stringify(shipments)
    );
  }, [shipments]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const auth = window.localStorage.getItem(STORAGE_KEYS.auth);
    if (auth === 'ok') setPage('app');
  }, []);

  const stats = useMemo(() => {
    return {
      totalClients: clients.length,
      totalShipments: shipments.length,
      totalColis: shipments.reduce(
        (sum, item) => sum + Number(item.qty || 0),
        0
      ),
      totalKg: shipments.reduce((sum, item) => sum + Number(item.kg || 0), 0),
      totalRevenue: shipments.reduce(
        (sum, item) => sum + shipmentTotal(item),
        0
      ),
    };
  }, [clients, shipments]);

  const filteredClients = useMemo(() => {
    const q = clientSearch.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter((client) =>
      [client.name, client.phone, client.email, client.address, client.note]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [clients, clientSearch]);

  function getClientHistory(client) {
    return shipments.filter(
      (item) =>
        sanitizePhone(item.clientPhone) === sanitizePhone(client.phone) ||
        item.clientName.toLowerCase() === client.name.toLowerCase()
    );
  }

  function goToApp() {
    setPage('login');
  }

  function handleLogin() {
    if (loginPassword === password) {
      window.localStorage.setItem(STORAGE_KEYS.auth, 'ok');
      setLoginError('');
      setPage('app');
      return;
    }
    setLoginError('Mot de passe incorrect');
  }

  function handleLogout() {
    window.localStorage.removeItem(STORAGE_KEYS.auth);
    setLoginPassword('');
    setLoginError('');
    setPage('home');
  }

  function handleChangePassword() {
    if (oldPassword !== password) {
      setPasswordMessage('Ancien mot de passe incorrect');
      return;
    }
    if (!newPassword || newPassword.length < 4) {
      setPasswordMessage('Le nouveau mot de passe est trop court');
      return;
    }
    setPassword(newPassword);
    setOldPassword('');
    setNewPassword('');
    setPasswordMessage('Mot de passe changé avec succès');
  }

  function handleAddClient() {
    if (!clientForm.name || !clientForm.phone) return;

    const exists = clients.some(
      (client) =>
        sanitizePhone(client.phone) === sanitizePhone(clientForm.phone)
    );
    if (exists) {
      alert('Ce client existe déjà.');
      return;
    }

    setClients([
      {
        id: Date.now(),
        ...clientForm,
        createdAt: new Date().toISOString().slice(0, 10),
      },
      ...clients,
    ]);

    setClientForm({ name: '', phone: '', email: '', address: '', note: '' });
  }

  function handleAddShipment() {
    if (
      !shipmentForm.clientName ||
      !shipmentForm.clientPhone ||
      !shipmentForm.qty ||
      !shipmentForm.kg ||
      !shipmentForm.unitPrice
    ) {
      alert('Veuillez remplir tous les champs de livraison.');
      return;
    }

    const newShipment = {
      id: Date.now(),
      clientName: shipmentForm.clientName,
      clientPhone: shipmentForm.clientPhone,
      qty: Number(shipmentForm.qty),
      kg: Number(shipmentForm.kg),
      unitPrice: Number(shipmentForm.unitPrice),
      status: shipmentForm.status,
      date: shipmentForm.date,
    };

    setShipments([newShipment, ...shipments]);

    const exists = clients.some(
      (client) =>
        sanitizePhone(client.phone) === sanitizePhone(shipmentForm.clientPhone)
    );

    if (!exists) {
      setClients([
        {
          id: Date.now() + 1,
          name: shipmentForm.clientName,
          phone: shipmentForm.clientPhone,
          email: '',
          address: '',
          note: 'Ajouté automatiquement depuis une livraison',
          createdAt: shipmentForm.date,
        },
        ...clients,
      ]);
    }

    setShipmentForm({
      clientName: '',
      clientPhone: '',
      qty: '',
      kg: '',
      unitPrice: '',
      status: 'En attente',
      date: new Date().toISOString().slice(0, 10),
    });
  }

  function deleteClient(id) {
    setClients(clients.filter((item) => item.id !== id));
  }

  function deleteShipment(id) {
    setShipments(shipments.filter((item) => item.id !== id));
  }

  function exportPDF(shipment) {
    const doc = new jsPDF();
    const total = shipmentTotal(shipment);

    doc.setFontSize(20);
    doc.text(COMPANY.siteName, 20, 20);
    doc.setFontSize(12);
    doc.text(`Application: ${COMPANY.appName}`, 20, 30);
    doc.text(`WhatsApp: ${COMPANY.whatsappDisplay}`, 20, 38);
    doc.text(`Email: ${COMPANY.email}`, 20, 46);
    doc.text(`Trajet: ${COMPANY.route}`, 20, 54);

    doc.setFontSize(16);
    doc.text('Facture de livraison', 20, 70);

    const lines = [
      `Date: ${shipment.date}`,
      `Nom du client: ${shipment.clientName}`,
      `Numero du client: ${shipment.clientPhone}`,
      `Qty de colis: ${shipment.qty}`,
      `Poids: ${shipment.kg} kg`,
      `Prix par kg: ${formatGNF(shipment.unitPrice)}`,
      `Total prix: ${formatGNF(total)}`,
      `Statut: ${shipment.status}`,
    ];

    let y = 84;
    lines.forEach((line) => {
      doc.text(line, 20, y);
      y += 10;
    });

    doc.save(
      `facture-${shipment.clientName.replace(/\s+/g, '-').toLowerCase()}.pdf`
    );
  }

  function printReceipt(shipment) {
    const total = shipmentTotal(shipment);
    const popup = window.open('', '_blank', 'width=700,height=700');
    if (!popup) return;

    popup.document.write(`
      <html>
        <head>
          <title>Reçu - ${shipment.clientName}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; }
            .box { max-width: 420px; margin: auto; border: 2px solid #111; border-radius: 12px; padding: 20px; }
            .line { border-top: 1px dashed #999; margin: 12px 0; }
            .total { font-size: 22px; font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="box">
            <h2>${COMPANY.siteName}</h2>
            <p>${COMPANY.route}</p>
            <p>WhatsApp: ${COMPANY.whatsappDisplay}</p>
            <div class="line"></div>
            <h3>Reçu de livraison</h3>
            <p><strong>Date:</strong> ${shipment.date}</p>
            <p><strong>Client:</strong> ${shipment.clientName}</p>
            <p><strong>Téléphone:</strong> ${shipment.clientPhone}</p>
            <p><strong>Colis:</strong> ${shipment.qty}</p>
            <p><strong>Kg:</strong> ${shipment.kg}</p>
            <p><strong>Prix/kg:</strong> ${formatGNF(shipment.unitPrice)}</p>
            <p class="total">Total: ${formatGNF(total)}</p>
            <p><strong>Statut:</strong> ${shipment.status}</p>
          </div>
        </body>
      </html>
    `);

    popup.document.close();
    popup.focus();
    popup.print();
  }

  function shareWhatsApp(shipment) {
    const total = shipmentTotal(shipment);
    const message = encodeURIComponent(
      `Facture ${COMPANY.siteName}\nClient: ${
        shipment.clientName
      }\nTéléphone: ${shipment.clientPhone}\nQty colis: ${shipment.qty}\nKg: ${
        shipment.kg
      }\nPrix/kg: ${formatGNF(shipment.unitPrice)}\nTotal: ${formatGNF(
        total
      )}\nTrajet: ${COMPANY.route}`
    );
    const number =
      sanitizePhone(shipment.clientPhone) || COMPANY.whatsappNumber;
    window.open(`https://wa.me/${number}?text=${message}`, '_blank');
  }

  function shareEmail(shipment) {
    const total = shipmentTotal(shipment);
    const subject = encodeURIComponent(
      `Facture livraison - ${shipment.clientName}`
    );
    const body = encodeURIComponent(
      `Facture ${COMPANY.siteName}\nClient: ${
        shipment.clientName
      }\nTéléphone: ${shipment.clientPhone}\nQty colis: ${shipment.qty}\nKg: ${
        shipment.kg
      }\nPrix/kg: ${formatGNF(shipment.unitPrice)}\nTotal: ${formatGNF(
        total
      )}\nTrajet: ${COMPANY.route}`
    );
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  }

  if (page === 'login') {
    return (
      <div
        style={{
          minHeight: '100vh',
          background: '#f1f5f9',
          display: 'grid',
          placeItems: 'center',
          padding: 16,
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: 420,
            background: 'white',
            borderRadius: 28,
            padding: 24,
            boxShadow: '0 10px 30px rgba(15,23,42,0.08)',
          }}
        >
          <h1 style={{ marginTop: 0, marginBottom: 8 }}>{COMPANY.siteName}</h1>
          <p style={{ color: '#64748b', marginTop: 0 }}>
            Connexion sécurisée à l'application cargo.
          </p>
          <div style={{ marginTop: 18, display: 'grid', gap: 14 }}>
            <AppInput
              label="Mot de passe"
              type="password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="Entrez le mot de passe"
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleLogin();
              }}
            />
            {loginError ? (
              <div style={{ color: '#dc2626', fontSize: 14 }}>{loginError}</div>
            ) : null}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 10,
              }}
            >
              <AppButton variant="secondary" onClick={() => setPage('home')}>
                Retour
              </AppButton>
              <AppButton onClick={handleLogin}>Se connecter</AppButton>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (page === 'app') {
    return (
      <div style={{ minHeight: '100vh', background: '#f8fafc', padding: 16 }}>
        <div
          style={{ maxWidth: 1280, margin: '0 auto', display: 'grid', gap: 20 }}
        >
          <div
            style={{
              background: 'white',
              borderRadius: 28,
              padding: 24,
              border: '1px solid #e2e8f0',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: 10,
                flexWrap: 'wrap',
                marginBottom: 16,
              }}
            >
              <div>
                <div style={{ fontSize: 30, fontWeight: 800 }}>
                  {COMPANY.siteName}
                </div>
                <div style={{ color: '#64748b' }}>
                  {COMPANY.appName} • Transit Chine vers Guinée
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <AppButton variant="secondary" onClick={() => setPage('home')}>
                  Accueil
                </AppButton>
                <AppButton
                  variant="secondary"
                  onClick={() => setShowPasswordBox(!showPasswordBox)}
                >
                  Changer mot de passe
                </AppButton>
                <AppButton variant="danger" onClick={handleLogout}>
                  Déconnexion
                </AppButton>
              </div>
            </div>

            <div style={{ display: 'grid', gap: 8, color: '#475569' }}>
              <div>
                <strong>WhatsApp:</strong> {COMPANY.whatsappDisplay}
              </div>
              <div>
                <strong>Email:</strong> {COMPANY.email}
              </div>
              <div>
                <strong>Trajet:</strong> {COMPANY.route}
              </div>
            </div>

            {showPasswordBox ? (
              <div
                style={{
                  marginTop: 18,
                  padding: 16,
                  borderRadius: 18,
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  display: 'grid',
                  gap: 12,
                }}
              >
                <AppInput
                  label="Ancien mot de passe"
                  type="password"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                />
                <AppInput
                  label="Nouveau mot de passe"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
                {passwordMessage ? (
                  <div style={{ fontSize: 14, color: '#334155' }}>
                    {passwordMessage}
                  </div>
                ) : null}
                <div>
                  <AppButton onClick={handleChangePassword}>Valider</AppButton>
                </div>
              </div>
            ) : null}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))',
              gap: 16,
            }}
          >
            <StatCard label="Clients" value={stats.totalClients} />
            <StatCard label="Livraisons" value={stats.totalShipments} />
            <StatCard label="Total colis" value={stats.totalColis} />
            <StatCard label="Poids total" value={`${stats.totalKg} kg`} />
            <StatCard
              label="Montant total"
              value={formatGNF(stats.totalRevenue)}
            />
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit,minmax(340px,1fr))',
              gap: 16,
            }}
          >
            <SectionCard title="Enregistrer un client">
              <div style={{ display: 'grid', gap: 12 }}>
                <AppInput
                  label="Nom du client"
                  value={clientForm.name}
                  onChange={(e) =>
                    setClientForm({ ...clientForm, name: e.target.value })
                  }
                />
                <AppInput
                  label="Numéro du client"
                  value={clientForm.phone}
                  onChange={(e) =>
                    setClientForm({ ...clientForm, phone: e.target.value })
                  }
                />
                <AppInput
                  label="Email"
                  value={clientForm.email}
                  onChange={(e) =>
                    setClientForm({ ...clientForm, email: e.target.value })
                  }
                />
                <AppInput
                  label="Adresse"
                  value={clientForm.address}
                  onChange={(e) =>
                    setClientForm({ ...clientForm, address: e.target.value })
                  }
                />
                <AppInput
                  label="Note"
                  value={clientForm.note}
                  onChange={(e) =>
                    setClientForm({ ...clientForm, note: e.target.value })
                  }
                />
                <div>
                  <AppButton onClick={handleAddClient}>
                    Enregistrer le client
                  </AppButton>
                </div>
              </div>
            </SectionCard>

            <SectionCard title="Ajouter une livraison">
              <div style={{ display: 'grid', gap: 12 }}>
                <AppInput
                  label="Nom du client"
                  value={shipmentForm.clientName}
                  onChange={(e) =>
                    setShipmentForm({
                      ...shipmentForm,
                      clientName: e.target.value,
                    })
                  }
                />
                <AppInput
                  label="Numéro du client"
                  value={shipmentForm.clientPhone}
                  onChange={(e) =>
                    setShipmentForm({
                      ...shipmentForm,
                      clientPhone: e.target.value,
                    })
                  }
                />
                <AppInput
                  label="Qty de colis"
                  type="number"
                  value={shipmentForm.qty}
                  onChange={(e) =>
                    setShipmentForm({ ...shipmentForm, qty: e.target.value })
                  }
                />
                <AppInput
                  label="Poids (kg)"
                  type="number"
                  value={shipmentForm.kg}
                  onChange={(e) =>
                    setShipmentForm({ ...shipmentForm, kg: e.target.value })
                  }
                />
                <AppInput
                  label="Prix par kg"
                  type="number"
                  value={shipmentForm.unitPrice}
                  onChange={(e) =>
                    setShipmentForm({
                      ...shipmentForm,
                      unitPrice: e.target.value,
                    })
                  }
                />
                <AppInput
                  label="Date"
                  type="date"
                  value={shipmentForm.date}
                  onChange={(e) =>
                    setShipmentForm({ ...shipmentForm, date: e.target.value })
                  }
                />
                <div
                  style={{
                    padding: 14,
                    borderRadius: 16,
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                  }}
                >
                  <strong>Total automatique:</strong>{' '}
                  {formatGNF(
                    Number(shipmentForm.kg || 0) *
                      Number(shipmentForm.unitPrice || 0)
                  )}
                </div>
                <div>
                  <AppButton onClick={handleAddShipment}>
                    Ajouter la livraison
                  </AppButton>
                </div>
              </div>
            </SectionCard>
          </div>

          <SectionCard
            title="Tableau des clients"
            right={
              <div style={{ width: 280 }}>
                <AppInput
                  placeholder="Rechercher un client"
                  value={clientSearch}
                  onChange={(e) => setClientSearch(e.target.value)}
                />
              </div>
            }
          >
            <Table
              columns={[
                'Nom',
                'Téléphone',
                'Email',
                'Adresse',
                'Note',
                'Date',
                'Historique',
                'Action',
              ]}
              rows={filteredClients}
              renderRow={(client) => {
                const history = getClientHistory(client);
                const totalAmount = history.reduce(
                  (sum, item) => sum + shipmentTotal(item),
                  0
                );
                return (
                  <tr key={client.id}>
                    <td
                      style={{ padding: 10, borderBottom: '1px solid #e2e8f0' }}
                    >
                      {client.name}
                    </td>
                    <td
                      style={{ padding: 10, borderBottom: '1px solid #e2e8f0' }}
                    >
                      {client.phone}
                    </td>
                    <td
                      style={{ padding: 10, borderBottom: '1px solid #e2e8f0' }}
                    >
                      {client.email || '-'}
                    </td>
                    <td
                      style={{ padding: 10, borderBottom: '1px solid #e2e8f0' }}
                    >
                      {client.address || '-'}
                    </td>
                    <td
                      style={{ padding: 10, borderBottom: '1px solid #e2e8f0' }}
                    >
                      {client.note || '-'}
                    </td>
                    <td
                      style={{ padding: 10, borderBottom: '1px solid #e2e8f0' }}
                    >
                      {client.createdAt}
                    </td>
                    <td
                      style={{ padding: 10, borderBottom: '1px solid #e2e8f0' }}
                    >
                      {history.length} livraison(s) • {formatGNF(totalAmount)}
                    </td>
                    <td
                      style={{ padding: 10, borderBottom: '1px solid #e2e8f0' }}
                    >
                      <AppButton
                        variant="danger"
                        onClick={() => deleteClient(client.id)}
                      >
                        Supprimer
                      </AppButton>
                    </td>
                  </tr>
                );
              }}
            />
          </SectionCard>

          <SectionCard title="Tableau des livraisons et factures">
            <Table
              columns={[
                'Client',
                'Téléphone',
                'Qty',
                'Kg',
                'Prix/kg',
                'Total',
                'Statut',
                'Date',
                'Actions',
              ]}
              rows={shipments}
              renderRow={(shipment) => (
                <tr key={shipment.id}>
                  <td
                    style={{ padding: 10, borderBottom: '1px solid #e2e8f0' }}
                  >
                    {shipment.clientName}
                  </td>
                  <td
                    style={{ padding: 10, borderBottom: '1px solid #e2e8f0' }}
                  >
                    {shipment.clientPhone}
                  </td>
                  <td
                    style={{ padding: 10, borderBottom: '1px solid #e2e8f0' }}
                  >
                    {shipment.qty}
                  </td>
                  <td
                    style={{ padding: 10, borderBottom: '1px solid #e2e8f0' }}
                  >
                    {shipment.kg} kg
                  </td>
                  <td
                    style={{ padding: 10, borderBottom: '1px solid #e2e8f0' }}
                  >
                    {formatGNF(shipment.unitPrice)}
                  </td>
                  <td
                    style={{ padding: 10, borderBottom: '1px solid #e2e8f0' }}
                  >
                    {formatGNF(shipmentTotal(shipment))}
                  </td>
                  <td
                    style={{ padding: 10, borderBottom: '1px solid #e2e8f0' }}
                  >
                    {shipment.status}
                  </td>
                  <td
                    style={{ padding: 10, borderBottom: '1px solid #e2e8f0' }}
                  >
                    {shipment.date}
                  </td>
                  <td
                    style={{ padding: 10, borderBottom: '1px solid #e2e8f0' }}
                  >
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <AppButton
                        variant="secondary"
                        onClick={() => exportPDF(shipment)}
                      >
                        PDF
                      </AppButton>
                      <AppButton
                        variant="secondary"
                        onClick={() => printReceipt(shipment)}
                      >
                        Reçu
                      </AppButton>
                      <AppButton
                        variant="secondary"
                        onClick={() => shareWhatsApp(shipment)}
                      >
                        WhatsApp
                      </AppButton>
                      <AppButton
                        variant="secondary"
                        onClick={() => shareEmail(shipment)}
                      >
                        Email
                      </AppButton>
                      <AppButton
                        variant="danger"
                        onClick={() => deleteShipment(shipment.id)}
                      >
                        Supprimer
                      </AppButton>
                    </div>
                  </td>
                </tr>
              )}
            />
          </SectionCard>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'white', color: '#0f172a' }}>
      <div
        style={{
          borderBottom: '1px solid #e2e8f0',
          position: 'sticky',
          top: 0,
          background: 'rgba(255,255,255,0.96)',
          backdropFilter: 'blur(6px)',
          zIndex: 20,
        }}
      >
        <div
          style={{
            maxWidth: 1280,
            margin: '0 auto',
            padding: 16,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div style={{ fontWeight: 800, fontSize: 22 }}>
              {COMPANY.siteName}
            </div>
            <div style={{ color: '#64748b', fontSize: 14 }}>
              Transit Chine vers Guinée
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <a
              href="#services"
              style={{ textDecoration: 'none', color: '#334155', padding: 10 }}
            >
              Services
            </a>
            <a
              href="#contact"
              style={{ textDecoration: 'none', color: '#334155', padding: 10 }}
            >
              Contact
            </a>
            <AppButton onClick={goToApp}>Ouvrir l'application</AppButton>
          </div>
        </div>
      </div>

      <div
        style={{
          background: 'linear-gradient(135deg,#020617,#0f172a,#1e293b)',
          color: 'white',
        }}
      >
        <div
          style={{
            maxWidth: 1280,
            margin: '0 auto',
            padding: '80px 16px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))',
            gap: 30,
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'grid', gap: 18 }}>
            <div
              style={{
                display: 'inline-block',
                padding: '10px 16px',
                borderRadius: 999,
                background: 'rgba(255,255,255,0.1)',
                border: '1px solid rgba(255,255,255,0.15)',
                width: 'fit-content',
              }}
            >
              Importation de colis Chine → Guinée
            </div>
            <h1 style={{ fontSize: 52, lineHeight: 1.05, margin: 0 }}>
              Votre site cargo professionnel.
            </h1>
            <p style={{ color: '#cbd5e1', fontSize: 18, maxWidth: 640 }}>
              <strong>{COMPANY.siteName}</strong> garde votre système cargo
              complet : clients, livraisons, factures PDF, partage WhatsApp et
              email.
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <a
                href={`https://wa.me/${COMPANY.whatsappNumber}`}
                target="_blank"
                rel="noreferrer"
                style={{
                  background: 'white',
                  color: '#0f172a',
                  padding: '14px 18px',
                  borderRadius: 16,
                  textDecoration: 'none',
                  fontWeight: 700,
                }}
              >
                Contacter sur WhatsApp
              </a>
              <AppButton variant="secondary" onClick={goToApp}>
                Accès sécurisé
              </AppButton>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2,minmax(0,1fr))',
              gap: 14,
            }}
          >
            {[
              [
                'Gestion des colis',
                'Enregistrement des quantités, kilos, prix et total automatique.',
              ],
              [
                'Factures PDF',
                'Création de factures et reçus prêts à partager.',
              ],
              ['Gestion clients', 'Historique client et recherche rapide.'],
              ['Connexion sécurisée', 'Mot de passe et sauvegarde locale.'],
            ].map(([title, text]) => (
              <div
                key={title}
                style={{
                  background: 'rgba(255,255,255,0.12)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: 24,
                  padding: 18,
                }}
              >
                <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>
                  {title}
                </div>
                <div style={{ color: '#e2e8f0', fontSize: 14 }}>{text}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div
        id="services"
        style={{
          maxWidth: 1280,
          margin: '0 auto',
          padding: '56px 16px',
          display: 'grid',
          gap: 18,
        }}
      >
        <h2 style={{ margin: 0, fontSize: 36 }}>Nos services</h2>
        <p style={{ color: '#64748b', maxWidth: 760 }}>
          Une solution simple pour gérer votre activité de transit et livraison
          de colis de la Chine vers la Guinée.
        </p>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))',
            gap: 16,
          }}
        >
          {[
            'Importation depuis la Chine',
            'Suivi des livraisons',
            'Gestion des clients',
            'Facturation automatique',
          ].map((item) => (
            <div
              key={item}
              style={{
                border: '1px solid #e2e8f0',
                borderRadius: 24,
                padding: 20,
                background: 'white',
              }}
            >
              <div style={{ fontSize: 20, fontWeight: 700 }}>{item}</div>
            </div>
          ))}
        </div>
      </div>

      <div
        id="contact"
        style={{ background: '#020617', color: 'white', padding: '56px 16px' }}
      >
        <div
          style={{ maxWidth: 1280, margin: '0 auto', display: 'grid', gap: 12 }}
        >
          <h2 style={{ margin: 0, fontSize: 36 }}>Contact</h2>
          <div>WhatsApp : {COMPANY.whatsappDisplay}</div>
          <div>Email : {COMPANY.email}</div>
          <div>Trajet : {COMPANY.route}</div>
        </div>
      </div>
    </div>
  );
}
