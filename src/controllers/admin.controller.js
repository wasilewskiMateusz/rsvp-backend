const pool = require('../db/pool');

// Pobierz wszystkie odpowiedzi (read-only)
const getAllResponses = async (req, res) => {
  try {
    const { token } = req.params;

    // Prosty token zabezpieczający - zmień na swój!
    const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'admin-dupa';

    if (token !== ADMIN_TOKEN) {
      return res.status(403).json({ error: 'Nieprawidłowy token dostępu' });
    }

    // Pobierz statystyki
    const statsResult = await pool.query(`
      SELECT 
        COUNT(DISTINCT i.id) as total_invitations,
        COUNT(DISTINCT i.id) FILTER (WHERE i.responded = TRUE) as responded_invitations,
        COUNT(DISTINCT g.id) as total_guests,
        COUNT(DISTINCT g.id) FILTER (WHERE r.is_attending = TRUE) as attending_wedding,
        COUNT(DISTINCT g.id) FILTER (WHERE r.is_attending = FALSE) as not_attending_wedding,
        COUNT(DISTINCT g.id) FILTER (WHERE r.attending_poprawiny = TRUE) as attending_poprawiny,
        COUNT(DISTINCT g.id) FILTER (WHERE r.attending_poprawiny = FALSE) as not_attending_poprawiny
      FROM invitations i
      JOIN guests g ON i.id = g.invitation_id
      LEFT JOIN responses r ON g.id = r.guest_id
    `);

    // Pobierz szczegółowe dane
    const detailsResult = await pool.query(`
      SELECT 
        i.id as invitation_id, 
        i.token,
        i.responded,
        i.can_add_plus_one,
        json_agg(
          json_build_object(
            'id', g.id,
            'firstName', g.first_name,
            'lastName', g.last_name,
            'isChild', g.is_child,
            'displayOrder', g.display_order,
            'isAttending', r.is_attending,
            'attendingPoprawiny', r.attending_poprawiny,
            'allergies', r.allergies,
            'updatedAt', r.updated_at
          ) ORDER BY g.display_order
        ) as guests
      FROM invitations i
      JOIN guests g ON i.id = g.invitation_id
      LEFT JOIN responses r ON g.id = r.guest_id
      GROUP BY i.id, i.token, i.responded, i.can_add_plus_one
      ORDER BY i.id
    `);

    res.json({
      stats: statsResult.rows[0],
      invitations: detailsResult.rows
    });

  } catch (error) {
    console.error('Error fetching admin data:', error);
    res.status(500).json({ error: 'Błąd serwera' });
  }
};

module.exports = {
  getAllResponses
};
