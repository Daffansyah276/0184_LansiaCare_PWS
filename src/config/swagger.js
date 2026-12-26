const swaggerDocument = {
    openapi: '3.0.3',
    info: {
        title: 'LansiaCare REST API',
        version: '1.0.0',
        description:
            'REST API Backend Posyandu Lansia (LansiaCare) berbasis Express.js, Sequelize, PostgreSQL, JWT Access & Refresh Token, serta RBAC (`Petugas` dan `Keluarga`).'
    },
    servers: [
        {
            url: '/',
            description: 'Server aktif (lokal / produksi)'
        },
        {
            url: 'http://localhost:3000',
            description: 'Development lokal'
        }
    ],
    tags: [
        { name: 'Auth', description: 'Registrasi, login, refresh token, dan profil akun' },
        { name: 'Lansia', description: 'CRUDS peserta lansia & parameter kesehatan vital' },
        { name: 'Jadwal', description: 'CRUDS jadwal kegiatan Posyandu' },
        { name: 'Perawat', description: 'CRUDS data perawat pendamping' },
        { name: 'Dokter', description: 'CRUDS data dokter penanggung jawab' },
        { name: 'Kehadiran', description: 'CRUDS presensi lansia pada jadwal (Many-to-Many)' },
        { name: 'Search', description: 'Pencarian global lintas entitas' }
    ],
    security: [{ bearerAuth: [] }],
    components: {
        securitySchemes: {
            bearerAuth: {
                type: 'http',
                scheme: 'bearer',
                bearerFormat: 'JWT',
                description: 'Masukkan access token dari hasil POST /api/auth/login (tanpa kata Bearer)'
            }
        },
        parameters: {
            IdParam: {
                name: 'id',
                in: 'path',
                required: true,
                schema: { type: 'integer', minimum: 1 },
                description: 'ID numerik resource'
            },
            SearchParam: {
                name: 'search',
                in: 'query',
                required: false,
                schema: { type: 'string' },
                description: 'Kata kunci pencarian (bisa juga memakai query ?q=)'
            }
        },
        schemas: {
            ErrorResponse: {
                type: 'object',
                properties: {
                    status: { type: 'string', example: 'error' },
                    message: { type: 'string', example: 'Terjadi kesalahan pada permintaan.' }
                }
            },
            RegisterInput: {
                type: 'object',
                required: ['nama_lengkap', 'username', 'password', 'role'],
                properties: {
                    nama_lengkap: { type: 'string', example: 'Budi Santoso' },
                    username: { type: 'string', example: 'budi_petugas' },
                    password: { type: 'string', minLength: 6, example: 'rahasia123' },
                    role: { type: 'string', enum: ['Petugas', 'Keluarga'], example: 'Petugas' }
                }
            },
            LoginInput: {
                type: 'object',
                required: ['username', 'password'],
                properties: {
                    username: { type: 'string', example: 'budi_petugas' },
                    password: { type: 'string', example: 'rahasia123' }
                }
            },
            RefreshInput: {
                type: 'object',
                required: ['refresh_token'],
                properties: {
                    refresh_token: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' }
                }
            },
            ProfileUpdateInput: {
                type: 'object',
                required: ['nama_lengkap', 'username'],
                properties: {
                    nama_lengkap: { type: 'string', example: 'Budi Santoso, S.Kep' },
                    username: { type: 'string', example: 'budi_petugas' },
                    password: { type: 'string', minLength: 6, example: 'passwordBaru123' }
                }
            },
            LansiaInput: {
                type: 'object',
                required: ['nik', 'nama_lengkap', 'tanggal_lahir', 'jenis_kelamin', 'alamat'],
                properties: {
                    nik: { type: 'string', pattern: '^\\d{16}$', example: '3402011205550001' },
                    nama_lengkap: { type: 'string', example: 'Siti Aminah' },
                    tanggal_lahir: { type: 'string', format: 'date', example: '1955-05-12' },
                    jenis_kelamin: { type: 'string', enum: ['Laki-laki', 'Perempuan'], example: 'Perempuan' },
                    alamat: { type: 'string', example: 'Jl. Melati No. 12, Kasihan, Bantul' },
                    tensi_sistolik: { type: 'integer', minimum: 50, maximum: 300, nullable: true, example: 120 },
                    tensi_diastolik: { type: 'integer', minimum: 30, maximum: 200, nullable: true, example: 80 },
                    gula_darah: { type: 'integer', minimum: 20, maximum: 1000, nullable: true, example: 110 },
                    tanggal_periksa: { type: 'string', format: 'date', nullable: true, example: '2026-12-26' },
                    id_perawat: { type: 'integer', nullable: true, example: 1 },
                    id_dokter: { type: 'integer', nullable: true, example: 1 }
                }
            },
            PemeriksaanInput: {
                type: 'object',
                properties: {
                    tensi_sistolik: { type: 'integer', minimum: 50, maximum: 300, example: 130 },
                    tensi_diastolik: { type: 'integer', minimum: 30, maximum: 200, example: 85 },
                    gula_darah: { type: 'integer', minimum: 20, maximum: 1000, example: 125 },
                    tanggal_periksa: { type: 'string', format: 'date', example: '2026-12-26' }
                }
            },
            JadwalInput: {
                type: 'object',
                required: ['nama_kegiatan', 'tanggal', 'waktu', 'lokasi'],
                properties: {
                    nama_kegiatan: { type: 'string', example: 'Senam & Cek Tensi Rutin' },
                    tanggal: { type: 'string', format: 'date', example: '2026-12-28' },
                    waktu: { type: 'string', example: '08:00 - 10:00 WIB' },
                    lokasi: { type: 'string', example: 'Balai Padukuhan Melati' },
                    keterangan: { type: 'string', nullable: true, example: 'Membawa kartu kontrol' },
                    id_perawat: { type: 'integer', nullable: true, example: 1 },
                    id_dokter: { type: 'integer', nullable: true, example: 1 }
                }
            },
            PerawatInput: {
                type: 'object',
                required: ['nama_lengkap', 'no_telepon'],
                properties: {
                    nama_lengkap: { type: 'string', example: 'Ns. Rina Kartika, S.Kep' },
                    no_str: { type: 'string', nullable: true, example: 'STR-PRW-2026-001' },
                    spesialisasi: { type: 'string', example: 'Keperawatan Geriatri' },
                    no_telepon: { type: 'string', example: '081234567890' },
                    status_aktif: { type: 'string', enum: ['Aktif', 'Nonaktif'], example: 'Aktif' }
                }
            },
            DokterInput: {
                type: 'object',
                required: ['nama_lengkap', 'no_telepon'],
                properties: {
                    nama_lengkap: { type: 'string', example: 'dr. Hendra Wijaya' },
                    no_str: { type: 'string', nullable: true, example: 'STR-DR-2026-001' },
                    spesialisasi: { type: 'string', example: 'Dokter Umum' },
                    no_telepon: { type: 'string', example: '081298765432' },
                    jadwal_praktik: { type: 'string', nullable: true, example: 'Senin & Kamis, 08:00 - 12:00' },
                    status_aktif: { type: 'string', enum: ['Aktif', 'Nonaktif'], example: 'Aktif' }
                }
            },
            KehadiranInput: {
                type: 'object',
                required: ['id_lansia', 'id_jadwal'],
                properties: {
                    id_lansia: { type: 'integer', example: 1 },
                    id_jadwal: { type: 'integer', example: 1 },
                    status_hadir: { type: 'string', enum: ['Hadir', 'Izin', 'Tidak Hadir'], example: 'Hadir' },
                    catatan: { type: 'string', nullable: true, example: 'Datang tepat waktu' }
                }
            }
        },
        responses: {
            BadRequest: {
                description: 'Input tidak valid (400)',
                content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
            },
            Unauthorized: {
                description: 'Token tidak ada, tidak valid, atau kedaluwarsa (401)',
                content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
            },
            Forbidden: {
                description: 'Akses ditolak karena role tidak sesuai (403)',
                content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
            },
            NotFound: {
                description: 'Data tidak ditemukan (404)',
                content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
            },
            Conflict: {
                description: 'Data duplikat / konflik constraint unik (409)',
                content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
            }
        }
    },
    paths: {
        '/api/auth/register': {
            post: {
                tags: ['Auth'],
                summary: 'Registrasi akun baru',
                security: [],
                requestBody: {
                    required: true,
                    content: { 'application/json': { schema: { $ref: '#/components/schemas/RegisterInput' } } }
                },
                responses: {
                    201: { description: 'Registrasi berhasil' },
                    400: { $ref: '#/components/responses/BadRequest' },
                    409: { $ref: '#/components/responses/Conflict' }
                }
            }
        },
        '/api/auth/login': {
            post: {
                tags: ['Auth'],
                summary: 'Login dan mendapatkan Access & Refresh Token JWT',
                security: [],
                requestBody: {
                    required: true,
                    content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginInput' } } }
                },
                responses: {
                    200: { description: 'Login berhasil (mengembalikan token & refresh_token)' },
                    400: { $ref: '#/components/responses/BadRequest' },
                    401: { $ref: '#/components/responses/Unauthorized' }
                }
            }
        },
        '/api/auth/refresh': {
            post: {
                tags: ['Auth'],
                summary: 'Memperbarui Access Token menggunakan Refresh Token',
                security: [],
                requestBody: {
                    required: true,
                    content: { 'application/json': { schema: { $ref: '#/components/schemas/RefreshInput' } } }
                },
                responses: {
                    200: { description: 'Token berhasil diperbarui' },
                    400: { $ref: '#/components/responses/BadRequest' },
                    401: { $ref: '#/components/responses/Unauthorized' }
                }
            }
        },
        '/api/auth/profile': {
            get: {
                tags: ['Auth'],
                summary: 'Lihat profil akun yang sedang login',
                responses: {
                    200: { description: 'Berhasil mengambil profil' },
                    401: { $ref: '#/components/responses/Unauthorized' },
                    404: { $ref: '#/components/responses/NotFound' }
                }
            },
            put: {
                tags: ['Auth'],
                summary: 'Perbarui profil akun sendiri',
                requestBody: {
                    required: true,
                    content: { 'application/json': { schema: { $ref: '#/components/schemas/ProfileUpdateInput' } } }
                },
                responses: {
                    200: { description: 'Profil berhasil diperbarui' },
                    400: { $ref: '#/components/responses/BadRequest' },
                    401: { $ref: '#/components/responses/Unauthorized' },
                    404: { $ref: '#/components/responses/NotFound' },
                    409: { $ref: '#/components/responses/Conflict' }
                }
            }
        },

        '/api/lansia': {
            get: {
                tags: ['Lansia'],
                summary: 'Ambil daftar & cari data lansia (Petugas & Keluarga)',
                parameters: [{ $ref: '#/components/parameters/SearchParam' }],
                responses: {
                    200: { description: 'Daftar lansia beserta relasi perawat & dokter' },
                    401: { $ref: '#/components/responses/Unauthorized' }
                }
            },
            post: {
                tags: ['Lansia'],
                summary: 'Tambah peserta lansia baru (Khusus Petugas)',
                requestBody: {
                    required: true,
                    content: { 'application/json': { schema: { $ref: '#/components/schemas/LansiaInput' } } }
                },
                responses: {
                    201: { description: 'Peserta lansia berhasil ditambahkan' },
                    400: { $ref: '#/components/responses/BadRequest' },
                    401: { $ref: '#/components/responses/Unauthorized' },
                    403: { $ref: '#/components/responses/Forbidden' },
                    404: { $ref: '#/components/responses/NotFound' },
                    409: { $ref: '#/components/responses/Conflict' }
                }
            }
        },
        '/api/lansia/{id}': {
            get: {
                tags: ['Lansia'],
                summary: 'Lihat detail peserta lansia (Petugas & Keluarga)',
                parameters: [{ $ref: '#/components/parameters/IdParam' }],
                responses: {
                    200: { description: 'Detail peserta lansia' },
                    400: { $ref: '#/components/responses/BadRequest' },
                    401: { $ref: '#/components/responses/Unauthorized' },
                    404: { $ref: '#/components/responses/NotFound' }
                }
            },
            put: {
                tags: ['Lansia'],
                summary: 'Perbarui data peserta lansia (Khusus Petugas)',
                parameters: [{ $ref: '#/components/parameters/IdParam' }],
                requestBody: {
                    required: true,
                    content: { 'application/json': { schema: { $ref: '#/components/schemas/LansiaInput' } } }
                },
                responses: {
                    200: { description: 'Data lansia berhasil diperbarui' },
                    400: { $ref: '#/components/responses/BadRequest' },
                    401: { $ref: '#/components/responses/Unauthorized' },
                    403: { $ref: '#/components/responses/Forbidden' },
                    404: { $ref: '#/components/responses/NotFound' },
                    409: { $ref: '#/components/responses/Conflict' }
                }
            },
            delete: {
                tags: ['Lansia'],
                summary: 'Hapus data peserta lansia (Khusus Petugas)',
                parameters: [{ $ref: '#/components/parameters/IdParam' }],
                responses: {
                    200: { description: 'Data lansia berhasil dihapus' },
                    400: { $ref: '#/components/responses/BadRequest' },
                    401: { $ref: '#/components/responses/Unauthorized' },
                    403: { $ref: '#/components/responses/Forbidden' },
                    404: { $ref: '#/components/responses/NotFound' }
                }
            }
        },
        '/api/lansia/{id}/pemeriksaan': {
            put: {
                tags: ['Lansia'],
                summary: 'Catat / perbarui parameter tensi & gula darah (Khusus Petugas)',
                parameters: [{ $ref: '#/components/parameters/IdParam' }],
                requestBody: {
                    required: true,
                    content: { 'application/json': { schema: { $ref: '#/components/schemas/PemeriksaanInput' } } }
                },
                responses: {
                    200: { description: 'Parameter pemeriksaan berhasil diperbarui' },
                    400: { $ref: '#/components/responses/BadRequest' },
                    401: { $ref: '#/components/responses/Unauthorized' },
                    403: { $ref: '#/components/responses/Forbidden' },
                    404: { $ref: '#/components/responses/NotFound' }
                }
            }
        },

        '/api/jadwal': {
            get: {
                tags: ['Jadwal'],
                summary: 'Ambil daftar & cari jadwal Posyandu (Petugas & Keluarga)',
                parameters: [{ $ref: '#/components/parameters/SearchParam' }],
                responses: {
                    200: { description: 'Daftar jadwal beserta relasi perawat & dokter' },
                    401: { $ref: '#/components/responses/Unauthorized' }
                }
            },
            post: {
                tags: ['Jadwal'],
                summary: 'Tambah jadwal Posyandu baru (Khusus Petugas)',
                requestBody: {
                    required: true,
                    content: { 'application/json': { schema: { $ref: '#/components/schemas/JadwalInput' } } }
                },
                responses: {
                    201: { description: 'Jadwal berhasil ditambahkan' },
                    400: { $ref: '#/components/responses/BadRequest' },
                    401: { $ref: '#/components/responses/Unauthorized' },
                    403: { $ref: '#/components/responses/Forbidden' },
                    404: { $ref: '#/components/responses/NotFound' }
                }
            }
        },
        '/api/jadwal/{id}': {
            get: {
                tags: ['Jadwal'],
                summary: 'Lihat detail jadwal Posyandu (Petugas & Keluarga)',
                parameters: [{ $ref: '#/components/parameters/IdParam' }],
                responses: {
                    200: { description: 'Detail jadwal' },
                    400: { $ref: '#/components/responses/BadRequest' },
                    401: { $ref: '#/components/responses/Unauthorized' },
                    404: { $ref: '#/components/responses/NotFound' }
                }
            },
            put: {
                tags: ['Jadwal'],
                summary: 'Perbarui jadwal Posyandu (Khusus Petugas)',
                parameters: [{ $ref: '#/components/parameters/IdParam' }],
                requestBody: {
                    required: true,
                    content: { 'application/json': { schema: { $ref: '#/components/schemas/JadwalInput' } } }
                },
                responses: {
                    200: { description: 'Jadwal berhasil diperbarui' },
                    400: { $ref: '#/components/responses/BadRequest' },
                    401: { $ref: '#/components/responses/Unauthorized' },
                    403: { $ref: '#/components/responses/Forbidden' },
                    404: { $ref: '#/components/responses/NotFound' }
                }
            },
            delete: {
                tags: ['Jadwal'],
                summary: 'Hapus jadwal Posyandu (Khusus Petugas)',
                parameters: [{ $ref: '#/components/parameters/IdParam' }],
                responses: {
                    200: { description: 'Jadwal berhasil dihapus' },
                    400: { $ref: '#/components/responses/BadRequest' },
                    401: { $ref: '#/components/responses/Unauthorized' },
                    403: { $ref: '#/components/responses/Forbidden' },
                    404: { $ref: '#/components/responses/NotFound' }
                }
            }
        },

        '/api/perawat': {
            get: {
                tags: ['Perawat'],
                summary: 'Ambil daftar & cari data perawat (Petugas & Keluarga)',
                parameters: [
                    { $ref: '#/components/parameters/SearchParam' },
                    {
                        name: 'status_aktif',
                        in: 'query',
                        required: false,
                        schema: { type: 'string', enum: ['Aktif', 'Nonaktif'] }
                    }
                ],
                responses: {
                    200: { description: 'Daftar perawat' },
                    400: { $ref: '#/components/responses/BadRequest' },
                    401: { $ref: '#/components/responses/Unauthorized' }
                }
            },
            post: {
                tags: ['Perawat'],
                summary: 'Tambah data perawat baru (Khusus Petugas)',
                requestBody: {
                    required: true,
                    content: { 'application/json': { schema: { $ref: '#/components/schemas/PerawatInput' } } }
                },
                responses: {
                    201: { description: 'Data perawat berhasil ditambahkan' },
                    400: { $ref: '#/components/responses/BadRequest' },
                    401: { $ref: '#/components/responses/Unauthorized' },
                    403: { $ref: '#/components/responses/Forbidden' },
                    409: { $ref: '#/components/responses/Conflict' }
                }
            }
        },
        '/api/perawat/{id}': {
            get: {
                tags: ['Perawat'],
                summary: 'Lihat detail perawat (Petugas & Keluarga)',
                parameters: [{ $ref: '#/components/parameters/IdParam' }],
                responses: {
                    200: { description: 'Detail perawat' },
                    400: { $ref: '#/components/responses/BadRequest' },
                    401: { $ref: '#/components/responses/Unauthorized' },
                    404: { $ref: '#/components/responses/NotFound' }
                }
            },
            put: {
                tags: ['Perawat'],
                summary: 'Perbarui data perawat (Khusus Petugas)',
                parameters: [{ $ref: '#/components/parameters/IdParam' }],
                requestBody: {
                    required: true,
                    content: { 'application/json': { schema: { $ref: '#/components/schemas/PerawatInput' } } }
                },
                responses: {
                    200: { description: 'Data perawat berhasil diperbarui' },
                    400: { $ref: '#/components/responses/BadRequest' },
                    401: { $ref: '#/components/responses/Unauthorized' },
                    403: { $ref: '#/components/responses/Forbidden' },
                    404: { $ref: '#/components/responses/NotFound' },
                    409: { $ref: '#/components/responses/Conflict' }
                }
            },
            delete: {
                tags: ['Perawat'],
                summary: 'Hapus data perawat (Khusus Petugas)',
                parameters: [{ $ref: '#/components/parameters/IdParam' }],
                responses: {
                    200: { description: 'Data perawat berhasil dihapus' },
                    400: { $ref: '#/components/responses/BadRequest' },
                    401: { $ref: '#/components/responses/Unauthorized' },
                    403: { $ref: '#/components/responses/Forbidden' },
                    404: { $ref: '#/components/responses/NotFound' }
                }
            }
        },

        '/api/dokter': {
            get: {
                tags: ['Dokter'],
                summary: 'Ambil daftar & cari data dokter (Petugas & Keluarga)',
                parameters: [
                    { $ref: '#/components/parameters/SearchParam' },
                    {
                        name: 'status_aktif',
                        in: 'query',
                        required: false,
                        schema: { type: 'string', enum: ['Aktif', 'Nonaktif'] }
                    }
                ],
                responses: {
                    200: { description: 'Daftar dokter' },
                    400: { $ref: '#/components/responses/BadRequest' },
                    401: { $ref: '#/components/responses/Unauthorized' }
                }
            },
            post: {
                tags: ['Dokter'],
                summary: 'Tambah data dokter baru (Khusus Petugas)',
                requestBody: {
                    required: true,
                    content: { 'application/json': { schema: { $ref: '#/components/schemas/DokterInput' } } }
                },
                responses: {
                    201: { description: 'Data dokter berhasil ditambahkan' },
                    400: { $ref: '#/components/responses/BadRequest' },
                    401: { $ref: '#/components/responses/Unauthorized' },
                    403: { $ref: '#/components/responses/Forbidden' },
                    409: { $ref: '#/components/responses/Conflict' }
                }
            }
        },
        '/api/dokter/{id}': {
            get: {
                tags: ['Dokter'],
                summary: 'Lihat detail dokter (Petugas & Keluarga)',
                parameters: [{ $ref: '#/components/parameters/IdParam' }],
                responses: {
                    200: { description: 'Detail dokter' },
                    400: { $ref: '#/components/responses/BadRequest' },
                    401: { $ref: '#/components/responses/Unauthorized' },
                    404: { $ref: '#/components/responses/NotFound' }
                }
            },
            put: {
                tags: ['Dokter'],
                summary: 'Perbarui data dokter (Khusus Petugas)',
                parameters: [{ $ref: '#/components/parameters/IdParam' }],
                requestBody: {
                    required: true,
                    content: { 'application/json': { schema: { $ref: '#/components/schemas/DokterInput' } } }
                },
                responses: {
                    200: { description: 'Data dokter berhasil diperbarui' },
                    400: { $ref: '#/components/responses/BadRequest' },
                    401: { $ref: '#/components/responses/Unauthorized' },
                    403: { $ref: '#/components/responses/Forbidden' },
                    404: { $ref: '#/components/responses/NotFound' },
                    409: { $ref: '#/components/responses/Conflict' }
                }
            },
            delete: {
                tags: ['Dokter'],
                summary: 'Hapus data dokter (Khusus Petugas)',
                parameters: [{ $ref: '#/components/parameters/IdParam' }],
                responses: {
                    200: { description: 'Data dokter berhasil dihapus' },
                    400: { $ref: '#/components/responses/BadRequest' },
                    401: { $ref: '#/components/responses/Unauthorized' },
                    403: { $ref: '#/components/responses/Forbidden' },
                    404: { $ref: '#/components/responses/NotFound' }
                }
            }
        },

        '/api/kehadiran': {
            get: {
                tags: ['Kehadiran'],
                summary: 'Ambil daftar & cari presensi lansia (Petugas & Keluarga)',
                parameters: [
                    { $ref: '#/components/parameters/SearchParam' },
                    {
                        name: 'status_hadir',
                        in: 'query',
                        required: false,
                        schema: { type: 'string', enum: ['Hadir', 'Izin', 'Tidak Hadir'] }
                    },
                    {
                        name: 'id_jadwal',
                        in: 'query',
                        required: false,
                        schema: { type: 'integer', minimum: 1 }
                    },
                    {
                        name: 'id_lansia',
                        in: 'query',
                        required: false,
                        schema: { type: 'integer', minimum: 1 }
                    }
                ],
                responses: {
                    200: { description: 'Daftar kehadiran beserta relasi lansia & jadwal' },
                    400: { $ref: '#/components/responses/BadRequest' },
                    401: { $ref: '#/components/responses/Unauthorized' }
                }
            },
            post: {
                tags: ['Kehadiran'],
                summary: 'Catat kehadiran lansia pada jadwal (Khusus Petugas)',
                requestBody: {
                    required: true,
                    content: { 'application/json': { schema: { $ref: '#/components/schemas/KehadiranInput' } } }
                },
                responses: {
                    201: { description: 'Data kehadiran berhasil dicatat' },
                    400: { $ref: '#/components/responses/BadRequest' },
                    401: { $ref: '#/components/responses/Unauthorized' },
                    403: { $ref: '#/components/responses/Forbidden' },
                    404: { $ref: '#/components/responses/NotFound' },
                    409: { $ref: '#/components/responses/Conflict' }
                }
            }
        },
        '/api/kehadiran/{id}': {
            get: {
                tags: ['Kehadiran'],
                summary: 'Lihat detail presensi (Petugas & Keluarga)',
                parameters: [{ $ref: '#/components/parameters/IdParam' }],
                responses: {
                    200: { description: 'Detail kehadiran' },
                    400: { $ref: '#/components/responses/BadRequest' },
                    401: { $ref: '#/components/responses/Unauthorized' },
                    404: { $ref: '#/components/responses/NotFound' }
                }
            },
            put: {
                tags: ['Kehadiran'],
                summary: 'Perbarui data presensi (Khusus Petugas)',
                parameters: [{ $ref: '#/components/parameters/IdParam' }],
                requestBody: {
                    required: true,
                    content: { 'application/json': { schema: { $ref: '#/components/schemas/KehadiranInput' } } }
                },
                responses: {
                    200: { description: 'Data kehadiran berhasil diperbarui' },
                    400: { $ref: '#/components/responses/BadRequest' },
                    401: { $ref: '#/components/responses/Unauthorized' },
                    403: { $ref: '#/components/responses/Forbidden' },
                    404: { $ref: '#/components/responses/NotFound' },
                    409: { $ref: '#/components/responses/Conflict' }
                }
            },
            delete: {
                tags: ['Kehadiran'],
                summary: 'Hapus data presensi (Khusus Petugas)',
                parameters: [{ $ref: '#/components/parameters/IdParam' }],
                responses: {
                    200: { description: 'Data kehadiran berhasil dihapus' },
                    400: { $ref: '#/components/responses/BadRequest' },
                    401: { $ref: '#/components/responses/Unauthorized' },
                    403: { $ref: '#/components/responses/Forbidden' },
                    404: { $ref: '#/components/responses/NotFound' }
                }
            }
        },

        '/api/search': {
            get: {
                tags: ['Search'],
                summary: 'Pencarian global lintas 5 entitas (Petugas & Keluarga)',
                parameters: [
                    {
                        name: 'q',
                        in: 'query',
                        required: true,
                        schema: { type: 'string' },
                        description: 'Kata kunci pencarian (bisa juga memakai ?search=)'
                    }
                ],
                responses: {
                    200: { description: 'Hasil pencarian dari lansia, jadwal, perawat, dokter, dan kehadiran' },
                    400: { $ref: '#/components/responses/BadRequest' },
                    401: { $ref: '#/components/responses/Unauthorized' }
                }
            }
        }
    }
};

module.exports = swaggerDocument;
