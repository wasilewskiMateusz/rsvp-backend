const pool = require('../db/pool');

// Pobierz zaproszenie po tokenie
const getInvitationByToken = async (req, res) => {
  try {
    const { token } = req.params;

    // Pobierz zaproszenie
    const invitationResult = await pool.query(
      'SELECT id, token, responded, can_add_plus_one FROM invitations WHERE token = $1',
      [token]
    );

    if (invitationResult.rows.length === 0) {
      return res.status(404).json({ error: 'Zaproszenie nie znalezione' });
    }

    const invitation = invitationResult.rows[0];

    // Pobierz gości
    const guestsResult = await pool.query(
      `SELECT g.id, g.first_name, g.last_name, g.is_child, g.display_order,
              r.is_attending, r.attending_poprawiny, r.allergies
       FROM guests g
       LEFT JOIN responses r ON g.id = r.guest_id
       WHERE g.invitation_id = $1
       ORDER BY g.display_order`,
      [invitation.id]
    );

    res.json({
      token: invitation.token,
      responded: invitation.responded,
      canAddPlusOne: invitation.can_add_plus_one,
      guests: guestsResult.rows.map(g => ({
        id: g.id,
        firstName: g.first_name,
        lastName: g.last_name,
        isChild: g.is_child,
        displayOrder: g.display_order,
        isAttending: g.is_attending,
        attendingPoprawiny: g.attending_poprawiny,
        allergies: g.allergies
      }))
    });
  } catch (error) {
    console.error('Error fetching invitation:', error);
    res.status(500).json({ error: 'Błąd serwera' });
  }
};

// Dodaj partnera do zaproszenia (tylko PLUS_ONE)
const addPartner = async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { token } = req.params;
    const { firstName, lastName } = req.body;

    if (!firstName || !lastName) {
      return res.status(400).json({ error: 'Imię i nazwisko są wymagane' });
    }

    await client.query('BEGIN');

    // Pobierz zaproszenie
    const invitationResult = await client.query(
      'SELECT id, can_add_plus_one FROM invitations WHERE token = $1',
      [token]
    );

    if (invitationResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Zaproszenie nie znalezione' });
    }

    const invitation = invitationResult.rows[0];

    // Sprawdź czy to PLUS_ONE
    if (!invitation.can_add_plus_one) {
      await client.query('ROLLBACK');
      return res.status(403).json({ error: 'To zaproszenie nie może dodać partnera' });
    }

    // Sprawdź ile już jest gości
    const guestsCountResult = await client.query(
      'SELECT COUNT(*) FROM guests WHERE invitation_id = $1',
      [invitation.id]
    );

    const guestsCount = parseInt(guestsCountResult.rows[0].count);

    // PLUS_ONE może mieć max 2 osoby (siebie + partner)
    if (guestsCount >= 2) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Partner został już dodany' });
    }

    // Dodaj partnera (display_order = 2)
    const newGuestResult = await client.query(
      `INSERT INTO guests (invitation_id, first_name, last_name, is_child, display_order)
       VALUES ($1, $2, $3, FALSE, 2)
       RETURNING id, first_name, last_name, is_child, display_order`,
      [invitation.id, firstName, lastName]
    );

    await client.query('COMMIT');

    const newGuest = newGuestResult.rows[0];
    res.json({
      success: true,
      guest: {
        id: newGuest.id,
        firstName: newGuest.first_name,
        lastName: newGuest.last_name,
        isChild: newGuest.is_child,
        displayOrder: newGuest.display_order
      }
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error adding partner:', error);
    res.status(500).json({ error: 'Błąd serwera' });
  } finally {
    client.release();
  }
};

// Usuń partnera (tylko dla PLUS_ONE)
const removePartner = async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { token, guestId } = req.params;

    await client.query('BEGIN');

    // Pobierz zaproszenie
    const invitationResult = await client.query(
      'SELECT id, can_add_plus_one FROM invitations WHERE token = $1',
      [token]
    );

    if (invitationResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Zaproszenie nie znalezione' });
    }

    const invitation = invitationResult.rows[0];

    if (!invitation.can_add_plus_one) {
      await client.query('ROLLBACK');
      return res.status(403).json({ error: 'Nie można usunąć gościa' });
    }

    // Sprawdź czy gość należy do tego zaproszenia
    const guestResult = await client.query(
      'SELECT id, display_order FROM guests WHERE id = $1 AND invitation_id = $2',
      [guestId, invitation.id]
    );

    if (guestResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Gość nie znaleziony' });
    }

    const guest = guestResult.rows[0];

    // Nie można usunąć osoby głównej (display_order = 1)
    if (guest.display_order === 1) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Nie można usunąć osoby głównej' });
    }

    // Usuń gościa (kaskadowo usuwa też response)
    await client.query('DELETE FROM guests WHERE id = $1', [guestId]);

    await client.query('COMMIT');

    res.json({ success: true, message: 'Partner usunięty' });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error removing partner:', error);
    res.status(500).json({ error: 'Błąd serwera' });
  } finally {
    client.release();
  }
};

module.exports = {
  getInvitationByToken,
  addPartner,
  removePartner
};