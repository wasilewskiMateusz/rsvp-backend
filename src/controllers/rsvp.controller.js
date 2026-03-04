const pool = require('../db/pool');

// Zapisz odpowiedzi na zaproszenie
const submitRSVP = async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { token } = req.params;
    const { responses } = req.body;

    console.log('=== RSVP REQUEST ===');
    console.log('Token:', token);
    console.log('Responses:', JSON.stringify(responses, null, 2));

    if (!responses || !Array.isArray(responses)) {
      return res.status(400).json({ error: 'Nieprawidłowe dane' });
    }

    await client.query('BEGIN');

    // Sprawdź czy zaproszenie istnieje
    const invitationResult = await client.query(
      'SELECT id FROM invitations WHERE token = $1',
      [token]
    );

    if (invitationResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Zaproszenie nie znalezione' });
    }

    const invitationId = invitationResult.rows[0].id;

    // Walidacja - sprawdź czy wszystkie guestId należą do tego zaproszenia
    const guestsResult = await client.query(
      'SELECT id FROM guests WHERE invitation_id = $1',
      [invitationId]
    );

    const validGuestIds = guestsResult.rows.map(g => g.id);
    const providedGuestIds = responses.map(r => r.guestId);

    // Sprawdź czy wszystkie ID są prawidłowe
    const allValid = providedGuestIds.every(id => validGuestIds.includes(id));
    if (!allValid) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Nieprawidłowe ID gościa' });
    }

    // Sprawdź czy wszystkie wymagane pola są wypełnione
    const allFieldsFilled = responses.every(r => 
      r.guestId && 
      typeof r.isAttending === 'boolean'
    );

    if (!allFieldsFilled) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Wszystkie pola są wymagane' });
    }

    // Usuń stare odpowiedzi
    await client.query(
      'DELETE FROM responses WHERE guest_id = ANY($1::int[])',
      [providedGuestIds]
    );

    // Dodaj nowe odpowiedzi
    for (const response of responses) {
      console.log('Inserting response:', {
        guestId: response.guestId,
        isAttending: response.isAttending,
        attendingPoprawiny: response.attendingPoprawiny,
        allergies: response.allergies
      });
      
      await client.query(
        `INSERT INTO responses (guest_id, is_attending, attending_poprawiny, allergies, updated_at)
         VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)`,
        [
          response.guestId, 
          response.isAttending, 
          response.attendingPoprawiny !== undefined ? response.attendingPoprawiny : null,
          response.allergies || null
        ]
      );
    }

    // Oznacz zaproszenie jako odpowiedziane
    await client.query(
      'UPDATE invitations SET responded = TRUE WHERE id = $1',
      [invitationId]
    );

    await client.query('COMMIT');

    res.json({ 
      success: true,
      message: 'Odpowiedź zapisana pomyślnie' 
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error submitting RSVP:', error);
    res.status(500).json({ error: 'Błąd serwera' });
  } finally {
    client.release();
  }
};

module.exports = {
  submitRSVP
};