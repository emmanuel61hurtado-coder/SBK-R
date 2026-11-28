package com.sbkr.sync.internal;

import com.sbkr.identity.Accounts;
import com.sbkr.shared.ApiException;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@Service
class SyncService {

    static final Set<String> TYPES = Set.of("ride", "motorcycle", "maintenance", "tire", "reminder", "circuit", "zone");
    private static final Pattern ID = Pattern.compile("[A-Za-z0-9-]{1,64}");
    private static final int MAX_RECORD_CHARS = 64 * 1024;
    private static final int MAX_RECORDS = 20_000;
    private static final int MAX_CHUNKS = 500;
    private static final int MAX_SAMPLES_PER_CHUNK = 300;
    /** Unas 4.000 horas a una posición por segundo. */
    private static final int MAX_USER_CHUNKS = 50_000;

    record Change(String type, String id, long baseVersion, boolean deleted, JsonNode data) {}

    record Stored(String type, String id, long version, boolean deleted, JsonNode data) {}

    record Result(String type, String id, String status, long version, Stored current) {}

    record Page(List<Stored> changes, long next, boolean more) {}

    private record Row(long version, boolean deleted, boolean same, String data) {}

    private record Sequenced(long seq, Stored record) {}

    private final JdbcClient db;
    private final Accounts accounts;
    private final JsonMapper json;

    SyncService(JdbcClient db, Accounts accounts, JsonMapper json) {
        this.db = db;
        this.accounts = accounts;
        this.json = json;
    }

    @Transactional(readOnly = true)
    public Page changes(UUID user, long since, int limit) {
        accounts.requireVerified(user);
        List<Sequenced> rows = db.sql("""
                select seq, type, id, version, deleted, data::text as data from sync_record
                where user_id = :user and seq > :since order by seq limit :limit""")
                .param("user", user).param("since", since).param("limit", limit + 1)
                .query((rs, n) -> new Sequenced(rs.getLong("seq"), new Stored(rs.getString("type"), rs.getString("id"),
                        rs.getLong("version"), rs.getBoolean("deleted"), parse(rs.getString("data")))))
                .list();
        boolean more = rows.size() > limit;
        List<Sequenced> page = more ? rows.subList(0, limit) : rows;
        long next = page.isEmpty() ? since : page.getLast().seq();
        return new Page(page.stream().map(Sequenced::record).toList(), next, more);
    }

    @Transactional
    public List<Result> push(UUID user, List<Change> changes) {
        accounts.requireVerified(user);
        changes.forEach(this::validate);
        // Los cambios de un usuario se aplican en serie: así el cursor "seq" nunca se salta filas.
        db.sql("select id from app_user where id = :user for update").param("user", user).query(UUID.class).single();
        List<Result> results = new ArrayList<>();
        for (Change change : changes) {
            results.add(apply(user, change));
        }
        long total = db.sql("select count(*) from sync_record where user_id = :user").param("user", user)
                .query(Long.class).single();
        if (total > MAX_RECORDS) {
            throw new ApiException(HttpStatus.CONTENT_TOO_LARGE, "quota", "Se superó el máximo de registros.");
        }
        return results;
    }

    private Result apply(UUID user, Change change) {
        String data = change.deleted() ? null : change.data().toString();
        Row row = db.sql("""
                select version, deleted, data is not distinct from cast(:data as jsonb) as same, data::text as data
                from sync_record where user_id = :user and type = :type and id = :id""")
                .param("data", data).param("user", user).param("type", change.type()).param("id", change.id())
                .query((rs, n) -> new Row(rs.getLong("version"), rs.getBoolean("deleted"), rs.getBoolean("same"),
                        rs.getString("data")))
                .optional().orElse(null);
        long version = row == null ? 0 : row.version();
        if (version != change.baseVersion()) {
            // Repetir un envío ya aplicado no es un conflicto.
            if (row != null && row.deleted() == change.deleted() && row.same()) {
                return new Result(change.type(), change.id(), "APPLIED", version, null);
            }
            Stored current = row == null ? null
                    : new Stored(change.type(), change.id(), version, row.deleted(), parse(row.data()));
            return new Result(change.type(), change.id(), "CONFLICT", version, current);
        }
        db.sql("""
                insert into sync_record (user_id, type, id, version, seq, deleted, data)
                values (:user, :type, :id, :version, nextval('record_seq'), :deleted, cast(:data as jsonb))
                on conflict (user_id, type, id) do update set version = excluded.version, seq = excluded.seq,
                deleted = excluded.deleted, data = excluded.data, updated_at = now()""")
                .param("user", user).param("type", change.type()).param("id", change.id()).param("version", version + 1)
                .param("deleted", change.deleted()).param("data", data)
                .update();
        if (change.deleted() && "ride".equals(change.type())) {
            db.sql("delete from sample_chunk where user_id = :user and ride_id = :id")
                    .param("user", user).param("id", change.id()).update();
        }
        return new Result(change.type(), change.id(), "APPLIED", version + 1, null);
    }

    @Transactional
    public void putSamples(UUID user, String rideId, int index, JsonNode samples) {
        accounts.requireVerified(user);
        checkChunk(rideId, index);
        if (samples == null || !samples.isArray() || samples.isEmpty() || samples.size() > MAX_SAMPLES_PER_CHUNK) {
            throw invalid("Cada bloque lleva entre 1 y " + MAX_SAMPLES_PER_CHUNK + " posiciones.");
        }
        for (JsonNode s : samples) {
            if (!inRange(s.path("lat"), 90) || !inRange(s.path("lon"), 180) || !s.path("t").isNumber()
                    || !s.path("segment").isNumber()) {
                throw invalid("Hay posiciones no válidas.");
            }
        }
        db.sql("""
                insert into sample_chunk (user_id, ride_id, idx, data) values (:user, :ride, :idx, cast(:data as jsonb))
                on conflict (user_id, ride_id, idx) do update set data = excluded.data""")
                .param("user", user).param("ride", rideId).param("idx", index).param("data", samples.toString())
                .update();
        long total = db.sql("select count(*) from sample_chunk where user_id = :user").param("user", user)
                .query(Long.class).single();
        if (total > MAX_USER_CHUNKS) {
            throw new ApiException(HttpStatus.CONTENT_TOO_LARGE, "quota", "Se superó el almacenamiento de recorridos.");
        }
    }

    public String samples(UUID user, String rideId, int index) {
        accounts.requireVerified(user);
        checkChunk(rideId, index);
        return db.sql("""
                select data::text from sample_chunk where user_id = :user and ride_id = :ride and idx = :idx""")
                .param("user", user).param("ride", rideId).param("idx", index)
                .query(String.class).optional()
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "not_found", "No existe ese bloque."));
    }

    /** Todos los datos de la persona. No requiere correo verificado: es un derecho sobre sus datos. */
    public List<Object> export(UUID user, String table) {
        String query = "records".equals(table)
                ? "select to_jsonb(r) - 'user_id' - 'seq' from sync_record r where user_id = :user and not deleted"
                : "select to_jsonb(c) - 'user_id' from sample_chunk c where user_id = :user order by ride_id, idx";
        return db.sql(query).param("user", user)
                .query((rs, n) -> (Object) parse(rs.getString(1))).list();
    }

    private void validate(Change change) {
        if (change == null || change.type() == null || !TYPES.contains(change.type()) || change.id() == null
                || !ID.matcher(change.id()).matches() || change.baseVersion() < 0) {
            throw invalid("Cambio con tipo, identificador o versión no válidos.");
        }
        if (change.deleted()) {
            return;
        }
        JsonNode data = change.data();
        if (data == null || !data.isObject() || !change.id().equals(data.path("id").asString(""))
                || data.toString().length() > MAX_RECORD_CHARS) {
            throw invalid("El contenido de " + change.type() + " no es válido.");
        }
    }

    private static void checkChunk(String rideId, int index) {
        if (!ID.matcher(rideId).matches() || index < 0 || index >= MAX_CHUNKS) {
            throw invalid("Bloque no válido.");
        }
    }

    private static boolean inRange(JsonNode value, double max) {
        return value.isNumber() && Math.abs(value.asDouble()) <= max;
    }

    private static ApiException invalid(String detail) {
        return new ApiException(HttpStatus.BAD_REQUEST, "invalid", detail);
    }

    private JsonNode parse(String text) {
        return text == null ? null : json.readTree(text);
    }
}
