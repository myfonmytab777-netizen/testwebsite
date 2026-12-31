const STORAGE_KEY = 'glacianbook_state_v2';
    const ADMIN_EMAIL = 'glacianmarket@gmail.com';
    const WHATSAPP_NUMBER = '601113035742';
    const SUPPORTED_LANGS = ['en', 'ms', 'zh', 'ta'];

    // In-memory store for uploaded PDFs during current session so large PDFs render immediately without quota errors
    const sessionPdfStore = {};
    const pdfDocCache = {};
    let activeRenderTask = null;

    function base64DataUrlToUint8Array(dataUrl) {
      const base64 = String(dataUrl || '').split(',')[1] || '';
      const raw = atob(base64);
      const bytes = new Uint8Array(raw.length);
      for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i);
      return bytes;
    }

    async function renderPdfPageToCanvas() {
      const canvas = document.getElementById('reader-pdf-canvas');
      const wrap = document.getElementById('reader-pdf-wrap');
      const loadingEl = document.getElementById('reader-pdf-loading');
      if (!canvas || !wrap || !state.reader.open) return;

      const book = (state.books || []).find(b => b.id === state.reader.bookId) || (state.books || [])[0];
      if (!book) return;
      const activePdfSrc = sessionPdfStore[book.id] || book.pdfDataUrl || book.pdfUrl || '';
      if (!activePdfSrc || !window.pdfjsLib) return;

      try {
        if (activeRenderTask) {
          try { activeRenderTask.cancel(); } catch (_e) {}
          activeRenderTask = null;
        }
        if (loadingEl) loadingEl.classList.remove('hidden');

        let pdfDoc = pdfDocCache[book.id];
        if (!pdfDoc) {
          const isHttpUrl = /^https?:\/\//i.test(activePdfSrc);
          const sourceParam = isHttpUrl
            ? { url: activePdfSrc }
            : { data: base64DataUrlToUint8Array(activePdfSrc) };
          pdfDoc = await window.pdfjsLib.getDocument(sourceParam).promise;
          pdfDocCache[book.id] = pdfDoc;
        }

        if (state.reader.totalPages !== pdfDoc.numPages) {
          state.reader.totalPages = pdfDoc.numPages;
          const badge = document.getElementById('reader-page-badge');
          if (badge) badge.textContent = `${state.reader.page} / ${state.reader.totalPages}`;
        }

        const safePage = Math.min(pdfDoc.numPages, Math.max(1, state.reader.page));
        state.reader.page = safePage;

        const page = await pdfDoc.getPage(safePage);
        const baseViewport = page.getViewport({ scale: 1 });
        const containerWidth = Math.max(260, wrap.clientWidth - 16);
        const fitScale = containerWidth / baseViewport.width;
        const zoomFactor = Number(state.reader.zoom || 100) / 100;
        const viewport = page.getViewport({ scale: fitScale * zoomFactor });

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const ctx = canvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        activeRenderTask = page.render({ canvasContext: ctx, viewport });
        await activeRenderTask.promise;
        activeRenderTask = null;
      } catch (err) {
        if (err && err.name === 'RenderingCancelledException') return;
        console.error('PDF render error:', err);
      } finally {
        if (loadingEl) loadingEl.classList.add('hidden');
      }
    }

    function hashSecret(input) {
      const str = String(input || '');
      let h1 = 2166136261;
      let h2 = 0x9e3779b9;
      for (let i = 0; i < str.length; i += 1) {
        const ch = str.charCodeAt(i);
        h1 ^= ch;
        h1 = Math.imul(h1, 16777619);
        h2 = Math.imul(h2 ^ ch, 0x85ebca6b);
      }
      return 'gbd_' + (h1 >>> 0).toString(16).padStart(8, '0') + '_' + (h2 >>> 0).toString(16).padStart(8, '0');
    }

    const SEEDED_ADMIN_HASH = hashSecret('GunungGlobal12#');

    const TRANSLATIONS = {
      en: {
        html_lang: 'en',
        orientation_portrait: 'PORTRAIT',
        orientation_landscape: 'LANDSCAPE',
        mode_customer: 'Customer',
        mode_admin: 'Admin',
        sql_pwa: 'SQL / PWA',
        notifications: 'Notifications',
        theme_toggle: 'Theme',
        close: 'Close',
        mark_all_read: 'Mark All Read',
        no_notifications: 'No notices published yet.',
        entry_badge: 'Account Entry',
        entry_title: 'Create Your GlacianBook Account',
        entry_sub: 'Register first to access the digital bookstore, or sign in with an existing customer or authorized admin account.',
        auth_register_tab: 'Register',
        auth_signin_tab: 'Sign In',
        auth_sign_out: 'Sign Out',
        auth_guest_demo: 'Continue as Guest Demo',
        auth_full_name: 'Full Name',
        auth_email: 'Email Address',
        auth_password: 'Password',
        auth_show_password: 'Show password',
        auth_hide_password: 'Hide password',
        auth_submit_register: 'Create Account & Enter Store',
        auth_submit_login: 'Sign In',
        auth_err_invalid: 'Invalid email or password.',
        auth_err_exists: 'An account with this email already exists.',
        auth_err_fields: 'Please complete all required fields.',
        auth_signed_in: 'Signed in successfully.',
        auth_registered: 'Account created. Welcome to GlacianBookDigital.',
        auth_signed_out: 'Signed out.',
        nav_home: 'Home', nav_explore: 'Explore', nav_library: 'My Library', nav_wishlist: 'Wishlist', nav_profile: 'Profile',
        nav_home_short: 'Home', nav_explore_short: 'Explore', nav_library_short: 'Library', nav_wishlist_short: 'Saved', nav_profile_short: 'Profile',
        mob_stats: 'Stats', mob_books: 'Books', mob_add: '+ Add', mob_vouchers: 'Vouchers', mob_verify: 'Verify',
        hero_title: 'Knowledge Opens the Way, Reading Builds the Future.',
        hero_sub: 'Every page brings new knowledge. Make reading a habit, build consistent discipline, and grow your wisdom for a better future.',
        search_placeholder: 'Search title or author...',
        featured: 'Featured Books',
        view_details: 'View Details', buy_now: 'Buy Now', add_book: '+ Add New Book', save: 'Save', saved: 'Saved',
        read_pdf: 'Read PDF', preview: 'Preview', free_preview: 'Free Sample Preview',
        reviews_title: 'Ratings & Reviews', your_name: 'Your name', post_review: 'Post Review', review_placeholder: 'Write a short review...',
        no_reviews_yet: 'No reviews yet. Be the first to share your feedback.',
        no_published_books: 'No published books yet.',
        no_library_books: 'No purchased books yet.', no_wishlist_books: 'Your wishlist is empty.',
        email_verified: 'Account Active', orders: 'Orders',
        lang_title: 'Settings — Language', lang_desc: 'Choose English, Bahasa Melayu, 中文, or தமிழ்.',
        lang_open: 'Open', lang_close: 'Close', lang_save: 'Save Language', lang_updated: 'Language updated',
        total_revenue: 'Revenue', total_books: 'Books', total_customers: 'Orders', pending_payments: 'Pending',
        admin_restricted: 'Admin Access Restricted', admin_restricted_desc: 'Sign in with the authorized admin account to manage books, vouchers, notices, and payments.',
        tab_dashboard: 'Dashboard', tab_books: 'Manage Books', tab_add_book: 'Add New Book', tab_vouchers: 'Vouchers',
        tab_notices: 'Notices', tab_payment_settings: 'Payment Setup', tab_payments: 'Verify',
        cat_all: 'All', cat_architecture: 'Architecture', cat_security: 'Security', cat_design: 'Design', cat_business: 'Business', cat_ai: 'AI & Data',
        status_published: 'Published', status_draft: 'Draft', status_active: 'Active', status_inactive: 'Inactive', status_expired: 'Expired',
        edit: 'Edit', delete: 'Delete', hide_draft: 'Hide (Draft)', publish: 'Publish', cancel_edit: 'Cancel Edit', save_changes: 'Save Changes', publish_book: 'Publish Book',
        checkout_title: 'Checkout', order_id: 'Order ID', verification_code: 'Verification Code', book_label: 'Book',
        bank_details: 'Bank Transfer Details', no_qr: 'No QR configured', customer_name: 'Customer Name', customer_phone: 'Phone Number', email_placeholder: 'Email',
        qr_payment_label: 'QR Payment (DuitNow)', qr_view_full: 'View Full', qr_download: 'Save / Download QR', qr_downloaded: 'QR code downloaded.',
        pay_bank: 'Bank Transfer', pay_qr: 'QR Payment', submit_whatsapp: 'Hantar Pesanan & Resit ke WhatsApp',
        proof_title: 'Bukti Pembayaran',
        proof_upload_btn: 'Upload Gambar Resit',
        proof_change_btn: 'Tukar Gambar',
        proof_remove_btn: 'Buang',
        proof_required: 'Sila muat naik bukti pembayaran (JPG, JPEG, PNG atau PDF) sebelum menghantar pesanan.',
        proof_invalid_type: 'Format tidak disokong. Sila pilih fail JPG, JPEG, PNG atau PDF.',
        proof_duplicate_order: 'Pesanan untuk buku ini sedang menunggu pengesahan (PENDING). Sila elak hantar berulang kali.',
        proof_pending_send_toast: 'Pesanan disimpan (Pending Verification). Sila tekan Send di WhatsApp untuk menghantar mesej & resit.',
        have_voucher: 'Have a Voucher Code?', voucher_placeholder: 'Enter Voucher Code',
        apply_voucher: 'Apply Voucher', remove_voucher: 'Remove Voucher', original_price: 'Original Price', discount_label: 'Discount', total_payment: 'Total Payment',
        approve_payment: 'APPROVE PAYMENT', reject_payment: 'REJECT PAYMENT',
        reader_prev: 'Prev', reader_next: 'Next',
        reader_note: 'No PDF file attached to this book yet. Upload the PDF in Admin → Manage Books → Edit.',
        toast_saved_wish: 'Saved to Wishlist', toast_removed_wish: 'Removed from Wishlist',
        toast_order_created: 'Order created',
        toast_approved: 'Approved order', toast_rejected: 'Rejected order',
        toast_order_deleted: 'Order deleted.',
        toast_book_deleted: 'Book deleted.',
        voucher_err_empty: 'Enter a voucher code.', voucher_err_invalid: 'Invalid voucher code.',
        voucher_err_inactive: 'This voucher is inactive.', voucher_err_expired: 'This voucher has expired.',
        voucher_err_limit: 'Voucher usage limit reached.', voucher_err_ineligible: 'Voucher is not applicable to this book.',
        voucher_ok: 'Voucher applied.',
        vch_total: 'Total Vouchers', vch_active: 'Active Vouchers', vch_expired: 'Expired Vouchers', vch_redemptions: 'Total Redemptions',
        vch_create: 'Create Voucher', vch_edit: 'Edit Voucher', vch_name: 'Voucher Name', vch_code: 'Voucher Code', vch_desc: 'Voucher Description',
        vch_pct: 'Percentage (%)', vch_fixed: 'Fixed Amount (RM)', vch_value: 'Discount Value', vch_min: 'Min Purchase (RM)', vch_max: 'Max Discount (RM)',
        vch_limit: 'Usage Limit', vch_applicable: 'Applicable Products', vch_select_all: 'Select All', vch_deselect_all: 'Deselect All',
        vch_all_books: 'All Books', vch_selected_fmt: '{n} Selected', vch_used_fmt: 'Used {u}/{l}', vch_exp_fmt: 'Exp {d}',
        vch_list: 'Voucher List', vch_history: 'Voucher Usage History', vch_no_history: 'No redemptions yet.', vch_activate: 'Activate', vch_deactivate: 'Deactivate',
        vch_dup: 'Voucher code already exists.', vch_created: 'Created voucher', vch_updated: 'Updated voucher', vch_deleted: 'Voucher deleted.',
        notice_title_heading: 'Send Bell Notification / Info', notice_title_ph: 'Notice Title',
        notice_msg_ph: 'Write info that will appear in the header bell icon...', notice_publish: 'Publish to Bell Notifications',
        notice_sent: 'Sent Notices', notice_deleted: 'Notice removed.', notice_toast: 'Notice sent to bell notifications.',
        pay_heading: 'Payment Settings (Bank Transfer & QR)', pay_bank_ph: 'Bank Name', pay_acc_ph: 'Bank Account Number',
        pay_holder_ph: 'Account Holder Name', pay_note_ph: 'Transfer Note / Reference Instructions', pay_qr_heading: 'QR Payment Image (JPG/PNG/WEBP)',
        pay_remove_qr: 'Remove QR', pay_replace_qr: 'Replace QR Code', pay_upload_qr: 'Upload QR Code', pay_save: 'Save Payment Settings', pay_saved: 'Payment settings saved.',
        supa_heading: 'Supabase Database & Storage Sync (Anon Key Only)', supa_url: 'Supabase Project URL', supa_key: 'Supabase Anon Key', supa_save: 'Save & Sync', supa_test: 'Test Connection',
        supa_disconnect: 'Disconnect', supa_disconnected: 'Disconnected from Supabase.',
        supa_status_connected: 'Connected & Synced', supa_status_disconnected: 'Disconnected', supa_status_invalid: 'Invalid Config',
        supa_invalid_url: 'Invalid URL or key format. Check Supabase Project URL and Anon Key.',
        supa_conn_failed: 'Connection failed or invalid key. Please verify your URL and Anon Key.',
        supa_saved: 'Supabase connected & synced with database.', supa_missing: 'Enter both Supabase Project URL and Anon Key first.', supa_ok: 'Connected & synced! Supabase database & storage ready.',
        book_title_ph: 'Book Title', book_author_ph: 'Author', book_price_ph: 'Price (RM)', book_desc_ph: 'Description',
        book_cover_lbl: 'Book Cover (JPG/PNG/WEBP)', book_preview_lbl: 'Preview Image (Optional)', book_no_preview: 'No sample page selected',
        book_replace_cover: 'Replace Book Cover', book_upload_cover: 'Upload Book Cover', book_replace_preview: 'Replace Preview', book_upload_preview: 'Upload Preview Image',
        book_pdf_lbl: 'PDF Book File (Max 50 MB)', book_private_bucket: 'Private Bucket', book_replace_pdf: 'Replace', book_remove_pdf: 'Remove',
        book_upload_pdf: 'Upload PDF Book', book_no_pdf: 'No PDF attached', book_uploading: 'Uploading...',
        book_err_img: 'Unsupported image format. Use JPG, PNG, or WEBP.', book_err_pdf_type: 'Only PDF files are accepted.',
        book_err_pdf_size: 'PDF exceeds 50 MB limit.', book_pdf_ready: 'PDF loaded and ready to view inside the reader.',
        book_updated: 'Updated', book_published: 'Published', book_draft: 'Saved as Draft',
        book_cloud_ok: 'Synced to Supabase database.',
        sql_modal_title: 'Supabase Database Schema & Storage Setup',
        sql_modal_note: 'Run this SQL once in your Supabase SQL Editor so books, vouchers, notices, payment settings, and orders sync across all devices.'
      },
      ms: {
        html_lang: 'ms',
        orientation_portrait: 'POTRET',
        orientation_landscape: 'LANDSKAP',
        mode_customer: 'Pelanggan',
        mode_admin: 'Admin',
        sql_pwa: 'SQL / PWA',
        notifications: 'Notifikasi',
        theme_toggle: 'Tema',
        close: 'Tutup',
        mark_all_read: 'Tanda Dibaca',
        no_notifications: 'Tiada notis diterbitkan lagi.',
        entry_badge: 'Akses Akaun',
        entry_title: 'Daftar Akaun GlacianBook Anda',
        entry_sub: 'Daftar dahulu untuk memasuki kedai buku digital, atau log masuk dengan akaun pelanggan atau admin yang sah.',
        auth_register_tab: 'Daftar',
        auth_signin_tab: 'Log Masuk',
        auth_sign_out: 'Log Keluar',
        auth_guest_demo: 'Teruskan sebagai Tetamu Demo',
        auth_full_name: 'Nama Penuh',
        auth_email: 'Alamat Emel',
        auth_password: 'Kata Laluan',
        auth_show_password: 'Tunjuk kata laluan',
        auth_hide_password: 'Sembunyi kata laluan',
        auth_submit_register: 'Cipta Akaun & Masuk',
        auth_submit_login: 'Log Masuk',
        auth_err_invalid: 'Emel atau kata laluan tidak sah.',
        auth_err_exists: 'Akaun dengan emel ini sudah wujud.',
        auth_err_fields: 'Sila lengkapkan semua ruangan.',
        auth_signed_in: 'Berjaya log masuk.',
        auth_registered: 'Akaun dicipta. Selamat datang ke GlacianBookDigital.',
        auth_signed_out: 'Berjaya log keluar.',
        nav_home: 'Utama', nav_explore: 'Teroka', nav_library: 'Pustaka', nav_wishlist: 'Simpanan', nav_profile: 'Profil',
        nav_home_short: 'Utama', nav_explore_short: 'Teroka', nav_library_short: 'Pustaka', nav_wishlist_short: 'Simpan', nav_profile_short: 'Profil',
        mob_stats: 'Statistik', mob_books: 'Buku', mob_add: '+ Tambah', mob_vouchers: 'Baucar', mob_verify: 'Sahkan',
        hero_title: 'Ilmu Membuka Jalan, Membaca Membina Masa Depan.',
        hero_sub: 'Setiap halaman membawa ilmu baharu. Jadikan membaca sebagai kebiasaan, bina disiplin secara konsisten dan tingkatkan pengetahuan untuk masa depan yang lebih baik.',
        search_placeholder: 'Cari tajuk atau penulis...',
        featured: 'Buku Pilihan',
        view_details: 'Lihat Butiran', buy_now: 'Beli Sekarang', add_book: '+ Tambah Buku', save: 'Simpan', saved: 'Disimpan',
        read_pdf: 'Baca PDF', preview: 'Pratonton', free_preview: 'Pratonton Sampel Percuma',
        reviews_title: 'Penilaian & Ulasan', your_name: 'Nama anda', post_review: 'Hantar Ulasan', review_placeholder: 'Tulis ulasan ringkas...',
        no_reviews_yet: 'Tiada ulasan lagi. Jadilah yang pertama berkongsi pendapat.',
        no_published_books: 'Tiada buku diterbitkan lagi.',
        no_library_books: 'Belum ada buku yang dibeli.', no_wishlist_books: 'Senarai simpanan anda kosong.',
        email_verified: 'Akaun Aktif', orders: 'Pesanan',
        lang_title: 'Tetapan — Bahasa', lang_desc: 'Pilih Bahasa Inggeris, Bahasa Melayu, Cina atau Tamil.',
        lang_open: 'Buka', lang_close: 'Tutup', lang_save: 'Simpan Bahasa', lang_updated: 'Bahasa dikemas kini',
        total_revenue: 'Hasil', total_books: 'Buku', total_customers: 'Pesanan', pending_payments: 'Menunggu',
        admin_restricted: 'Akses Admin Terhad', admin_restricted_desc: 'Log masuk dengan akaun admin yang sah untuk mengurus buku, baucar, notis dan bayaran.',
        tab_dashboard: 'Papan Pemuka', tab_books: 'Urus Buku', tab_add_book: 'Tambah Buku', tab_vouchers: 'Baucar',
        tab_notices: 'Notis', tab_payment_settings: 'Tetapan Bayaran', tab_payments: 'Sahkan',
        cat_all: 'Semua', cat_architecture: 'Seni Bina', cat_security: 'Keselamatan', cat_design: 'Reka Bentuk', cat_business: 'Perniagaan', cat_ai: 'AI & Data',
        status_published: 'Diterbitkan', status_draft: 'Draf', status_active: 'Aktif', status_inactive: 'Tidak Aktif', status_expired: 'Tamat Tempoh',
        edit: 'Edit', delete: 'Padam', hide_draft: 'Sembunyi (Draf)', publish: 'Terbit', cancel_edit: 'Batal Edit', save_changes: 'Simpan Perubahan', publish_book: 'Terbitkan Buku',
        checkout_title: 'Checkout', order_id: 'ID Pesanan', verification_code: 'Kod Pengesahan', book_label: 'Buku',
        bank_details: 'Maklumat Pindahan Bank', no_qr: 'Tiada QR ditetapkan', customer_name: 'Nama Pelanggan', customer_phone: 'Nombor Telefon', email_placeholder: 'Emel',
        qr_payment_label: 'Bayaran QR (DuitNow)', qr_view_full: 'Lihat Penuh', qr_download: 'Simpan / Muat Turun QR', qr_downloaded: 'Kod QR berjaya dimuat turun.',
        pay_bank: 'Pindahan Bank', pay_qr: 'Bayaran QR', submit_whatsapp: 'Hantar Pesanan & Resit ke WhatsApp',
        proof_title: 'Bukti Pembayaran',
        proof_upload_btn: 'Upload Gambar Resit',
        proof_change_btn: 'Tukar Gambar',
        proof_remove_btn: 'Buang',
        proof_required: 'Sila muat naik bukti pembayaran (JPG, JPEG, PNG atau PDF) sebelum menghantar pesanan.',
        proof_invalid_type: 'Format tidak disokong. Sila pilih fail JPG, JPEG, PNG atau PDF.',
        proof_duplicate_order: 'Pesanan untuk buku ini sedang menunggu pengesahan (PENDING). Sila elak hantar berulang kali.',
        proof_pending_send_toast: 'Pesanan disimpan (Pending Verification). Sila tekan Send di WhatsApp untuk menghantar mesej & resit.',
        have_voucher: 'Ada Kod Baucar?', voucher_placeholder: 'Masukkan Kod Baucar',
        apply_voucher: 'Guna Baucar', remove_voucher: 'Buang Baucar', original_price: 'Harga Asal', discount_label: 'Diskaun', total_payment: 'Jumlah Bayaran',
        approve_payment: 'LULUSKAN BAYARAN', reject_payment: 'TOLAK BAYARAN',
        reader_prev: 'Sebelum', reader_next: 'Seterusnya',
        reader_note: 'Tiada fail PDF dilampirkan pada buku ini lagi. Sila muat naik fail PDF di Admin → Urus Buku → Edit.',
        toast_saved_wish: 'Disimpan ke senarai', toast_removed_wish: 'Dibuang daripada senarai',
        toast_order_created: 'Pesanan dicipta',
        toast_approved: 'Pesanan diluluskan', toast_rejected: 'Pesanan ditolak',
        toast_order_deleted: 'Pesanan dipadam.',
        toast_book_deleted: 'Buku dipadam.',
        voucher_err_empty: 'Masukkan kod baucar.', voucher_err_invalid: 'Kod baucar tidak sah.',
        voucher_err_inactive: 'Baucar ini tidak aktif.', voucher_err_expired: 'Baucar ini telah tamat tempoh.',
        voucher_err_limit: 'Had penggunaan baucar telah dicapai.', voucher_err_ineligible: 'Baucar tidak sah untuk buku ini.',
        voucher_ok: 'Baucar digunakan.',
        vch_total: 'Jumlah Baucar', vch_active: 'Baucar Aktif', vch_expired: 'Tamat Tempoh', vch_redemptions: 'Jumlah Tebusan',
        vch_create: 'Cipta Baucar', vch_edit: 'Edit Baucar', vch_name: 'Nama Baucar', vch_code: 'Kod Baucar', vch_desc: 'Penerangan Baucar',
        vch_pct: 'Peratus (%)', vch_fixed: 'Jumlah Tetap (RM)', vch_value: 'Nilai Diskaun', vch_min: 'Belian Min (RM)', vch_max: 'Diskaun Maks (RM)',
        vch_limit: 'Had Guna', vch_applicable: 'Produk Berkaitan', vch_select_all: 'Pilih Semua', vch_deselect_all: 'Nyahpilih Semua',
        vch_all_books: 'Semua Buku', vch_selected_fmt: '{n} Dipilih', vch_used_fmt: 'Guna {u}/{l}', vch_exp_fmt: 'Tamat {d}',
        vch_list: 'Senarai Baucar', vch_history: 'Sejarah Penggunaan Baucar', vch_no_history: 'Belum ada tebusan.', vch_activate: 'Aktifkan', vch_deactivate: 'Nyahaktifkan',
        vch_dup: 'Kod baucar sudah wujud.', vch_created: 'Baucar dicipta', vch_updated: 'Baucar dikemas kini', vch_deleted: 'Baucar dipadam.',
        notice_title_heading: 'Hantar Notifikasi Loceng / Info', notice_title_ph: 'Tajuk Notis',
        notice_msg_ph: 'Tulis info yang akan dipaparkan pada ikon loceng...', notice_publish: 'Terbitkan ke Notifikasi Loceng',
        notice_sent: 'Notis Dihantar', notice_deleted: 'Notis dipadam.', notice_toast: 'Notis dihantar ke ikon loceng.',
        pay_heading: 'Tetapan Bayaran (Bank & QR)', pay_bank_ph: 'Nama Bank', pay_acc_ph: 'Nombor Akaun Bank',
        pay_holder_ph: 'Nama Pemegang Akaun', pay_note_ph: 'Nota Pindahan / Arahan Rujukan', pay_qr_heading: 'Imej Bayaran QR (JPG/PNG/WEBP)',
        pay_remove_qr: 'Buang QR', pay_replace_qr: 'Tukar Kod QR', pay_upload_qr: 'Muat Naik Kod QR', pay_save: 'Simpan Tetapan Bayaran', pay_saved: 'Tetapan bayaran disimpan.',
        supa_heading: 'Penyegerakan Database & Storan Supabase (Anon Key Sahaja)', supa_url: 'URL Projek Supabase', supa_key: 'Kunci Anon Supabase', supa_save: 'Simpan & Segerak', supa_test: 'Uji Sambungan',
        supa_disconnect: 'Putuskan Sambungan', supa_disconnected: 'Sambungan Supabase diputuskan.',
        supa_status_connected: 'Bersambung & Tersegerak', supa_status_disconnected: 'Terputus (Disconnected)', supa_status_invalid: 'Kod / Konfigurasi Salah',
        supa_invalid_url: 'Kod atau format URL/Key salah. Sila semak URL Projek dan Anon Key Supabase.',
        supa_conn_failed: 'Gagal bersambung atau kod/key salah. Sila semak semula URL dan Anon Key.',
        supa_saved: 'Supabase bersambung & disegerakkan ke database.', supa_missing: 'Masukkan URL Projek dan Anon Key Supabase dahulu.', supa_ok: 'Bersambung & tersegerak! Database & storan Supabase sedia.',
        book_title_ph: 'Tajuk Buku', book_author_ph: 'Penulis', book_price_ph: 'Harga (RM)', book_desc_ph: 'Penerangan',
        book_cover_lbl: 'Kulit Buku (JPG/PNG/WEBP)', book_preview_lbl: 'Imej Pratonton (Pilihan)', book_no_preview: 'Tiada halaman sampel dipilih',
        book_replace_cover: 'Tukar Kulit Buku', book_upload_cover: 'Muat Naik Kulit Buku', book_replace_preview: 'Tukar Pratonton', book_upload_preview: 'Muat Naik Pratonton',
        book_pdf_lbl: 'Fail Buku PDF (Maks 50 MB)', book_private_bucket: 'Storan Peribadi', book_replace_pdf: 'Tukar', book_remove_pdf: 'Buang',
        book_upload_pdf: 'Muat Naik Buku PDF', book_no_pdf: 'Tiada PDF dilampirkan', book_uploading: 'Memuat naik...',
        book_err_img: 'Format imej tidak disokong. Guna JPG, PNG, atau WEBP.', book_err_pdf_type: 'Hanya fail PDF diterima.',
        book_err_pdf_size: 'PDF melebihi had 50 MB.', book_pdf_ready: 'PDF sedia dipaparkan dalam pembaca.',
        book_updated: 'Dikemas kini', book_published: 'Diterbitkan', book_draft: 'Disimpan sebagai Draf',
        book_cloud_ok: 'Berjaya disegerakkan ke database Supabase.',
        sql_modal_title: 'Skema Database & Storan Supabase',
        sql_modal_note: 'Jalankan skrip SQL ini sekali di Supabase SQL Editor supaya buku, baucar, notis, tetapan bayaran, dan pesanan kelihatan di semua peranti.'
      },
      zh: {
        html_lang: 'zh',
        orientation_portrait: '竖屏',
        orientation_landscape: '横屏',
        mode_customer: '顾客',
        mode_admin: '管理员',
        sql_pwa: 'SQL / PWA',
        notifications: '通知',
        theme_toggle: '主题',
        close: '关闭',
        mark_all_read: '全部标为已读',
        no_notifications: '暂无新通知。',
        entry_badge: '账户入口',
        entry_title: '创建您的 GlacianBook 账户',
        entry_sub: '请先注册以访问数字书店，或使用现有顾客或授权管理员账户登录。',
        auth_register_tab: '注册',
        auth_signin_tab: '登录',
        auth_sign_out: '退出登录',
        auth_guest_demo: '以访客演示模式继续',
        auth_full_name: '姓名',
        auth_email: '电子邮箱',
        auth_password: '密码',
        auth_show_password: '显示密码',
        auth_hide_password: '隐藏密码',
        auth_submit_register: '创建账户并进入书店',
        auth_submit_login: '登录',
        auth_err_invalid: '邮箱或密码错误。',
        auth_err_exists: '该邮箱已注册账户。',
        auth_err_fields: '请填写所有必填项。',
        auth_signed_in: '登录成功。',
        auth_registered: '账户已创建，欢迎来到 GlacianBookDigital。',
        auth_signed_out: '已退出登录。',
        nav_home: '首页', nav_explore: '探索', nav_library: '我的书库', nav_wishlist: '收藏', nav_profile: '个人',
        nav_home_short: '首页', nav_explore_short: '探索', nav_library_short: '书库', nav_wishlist_short: '收藏', nav_profile_short: '个人',
        mob_stats: '统计', mob_books: '书籍', mob_add: '+ 添加', mob_vouchers: '优惠券', mob_verify: '核验',
        hero_title: '知识开辟道路，阅读创造未来。',
        hero_sub: '每一页都带来新的知识。让阅读成为习惯，持之以恒地培养自律，提升智慧，迎接更美好的未来。',
        search_placeholder: '搜索书名或作者...',
        featured: '精选书籍',
        view_details: '查看详情', buy_now: '立即购买', add_book: '+ 添加新书', save: '收藏', saved: '已收藏',
        read_pdf: '阅读 PDF', preview: '预览', free_preview: '免费试读预览',
        reviews_title: '评分与评论', your_name: '您的姓名', post_review: '发布评论', review_placeholder: '写下您的简短评价...',
        no_reviews_yet: '暂无评论，快来抢沙发吧。',
        no_published_books: '暂无已发布书籍。',
        no_library_books: '您尚未购买任何书籍。', no_wishlist_books: '您的收藏夹是空的。',
        email_verified: '账户已激活', orders: '订单',
        lang_title: '设置 — 语言', lang_desc: '选择英语、马来语、中文或泰米尔语。',
        lang_open: '打开', lang_close: '关闭', lang_save: '保存语言', lang_updated: '语言已更新',
        total_revenue: '总收入', total_books: '书籍数', total_customers: '订单数', pending_payments: '待审核',
        admin_restricted: '管理员权限受限', admin_restricted_desc: '请使用授权管理员账户登录以管理书籍、优惠券、通知与付款。',
        tab_dashboard: '仪表盘', tab_books: '管理书籍', tab_add_book: '添加新书', tab_vouchers: '优惠券',
        tab_notices: '通知管理', tab_payment_settings: '收款设置', tab_payments: '付款审核',
        cat_all: '全部', cat_architecture: '架构', cat_security: '安全', cat_design: '设计', cat_business: '商业', cat_ai: 'AI 与数据',
        status_published: '已发布', status_draft: '草稿', status_active: '启用', status_inactive: '停用', status_expired: '已过期',
        edit: '编辑', delete: '删除', hide_draft: '设为草稿', publish: '发布', cancel_edit: '取消编辑', save_changes: '保存更改', publish_book: '发布书籍',
        checkout_title: 'Checkout', order_id: '订单号', verification_code: '验证码', book_label: '书籍',
        bank_details: '银行转账信息', no_qr: '未设置二维码', customer_name: '顾客姓名', customer_phone: '电话号码', email_placeholder: '电子邮箱',
        qr_payment_label: '二维码收款 (DuitNow)', qr_view_full: '查看大图', qr_download: '保存 / 下载二维码', qr_downloaded: '二维码已下载。',
        pay_bank: '银行转账', pay_qr: '扫码支付', submit_whatsapp: 'Hantar Pesanan & Resit ke WhatsApp',
        proof_title: 'Bukti Pembayaran',
        proof_upload_btn: 'Upload Gambar Resit',
        proof_change_btn: 'Tukar Gambar',
        proof_remove_btn: 'Buang',
        proof_required: 'Sila muat naik bukti pembayaran (JPG, JPEG, PNG atau PDF) sebelum menghantar pesanan.',
        proof_invalid_type: 'Format tidak disokong. Sila pilih fail JPG, JPEG, PNG atau PDF.',
        proof_duplicate_order: '此书籍已有待审核订单 (PENDING)，请勿重复提交。',
        proof_pending_send_toast: 'Pesanan disimpan (Pending Verification). Sila tekan Send di WhatsApp untuk menghantar mesej & resit.',
        have_voucher: '有优惠券吗？', voucher_placeholder: '输入优惠券代码',
        apply_voucher: '使用优惠券', remove_voucher: '移除优惠券', original_price: '原价', discount_label: '优惠', total_payment: '实付总额',
        approve_payment: '批准付款', reject_payment: '拒绝付款',
        reader_prev: '上一页', reader_next: '下一页',
        reader_note: '此书籍尚未附加 PDF 文件，请在管理员后台上传。',
        toast_saved_wish: '已加入收藏', toast_removed_wish: '已取消收藏',
        toast_order_created: '订单已创建',
        toast_approved: '已批准订单', toast_rejected: '已拒绝订单',
        toast_order_deleted: '订单已删除。',
        toast_book_deleted: '书籍已删除。',
        voucher_err_empty: '请输入优惠券代码。', voucher_err_invalid: '无效的优惠券代码。',
        voucher_err_inactive: '该优惠券未启用。', voucher_err_expired: '该优惠券已过期。',
        voucher_err_limit: '该优惠券已达使用上限。', voucher_err_ineligible: '此书籍不适用该优惠券。',
        voucher_ok: '优惠券已应用。',
        vch_total: '优惠券总数', vch_active: '生效中', vch_expired: '已过期', vch_redemptions: '累计核销',
        vch_create: '创建优惠券', vch_edit: '编辑优惠券', vch_name: '优惠券名称', vch_code: '优惠券代码', vch_desc: '优惠券说明',
        vch_pct: '百分比 (%)', vch_fixed: '固定金额 (RM)', vch_value: '折扣数值', vch_min: '最低消费 (RM)', vch_max: '最高抵扣 (RM)',
        vch_limit: '使用上限', vch_applicable: '适用书籍', vch_select_all: '全选', vch_deselect_all: '取消全选',
        vch_all_books: '全部书籍', vch_selected_fmt: '已选 {n} 本', vch_used_fmt: '已用 {u}/{l}', vch_exp_fmt: '截止 {d}',
        vch_list: '优惠券列表', vch_history: '使用记录', vch_no_history: '暂无使用记录。', vch_activate: '启用', vch_deactivate: '停用',
        vch_dup: '优惠券代码已存在。', vch_created: '已创建优惠券', vch_updated: '已更新优惠券', vch_deleted: '已删除优惠券。',
        notice_title_heading: '发布铃铛通知 / 公告', notice_title_ph: '通知标题',
        notice_msg_ph: '输入将在顶部铃铛图标中显示的通知内容...', notice_publish: '发布通知',
        notice_sent: '已发通知', notice_deleted: '通知已删除。', notice_toast: '通知已发布到铃铛。',
        pay_heading: '收款设置（银行转账与二维码）', pay_bank_ph: '银行名称', pay_acc_ph: '银行账号',
        pay_holder_ph: '账户持有人姓名', pay_note_ph: '转账备注 / 参考说明', pay_qr_heading: '二维码收款图 (JPG/PNG/WEBP)',
        pay_remove_qr: '移除二维码', pay_replace_qr: '更换二维码', pay_upload_qr: '上传二维码', pay_save: '保存收款设置', pay_saved: '收款设置已保存。',
        supa_heading: 'Supabase 数据库与存储同步（仅限 Anon Key）', supa_url: 'Supabase 项目 URL', supa_key: 'Supabase Anon Key', supa_save: '保存并同步', supa_test: '测试连接',
        supa_disconnect: '断开连接', supa_disconnected: '已断开 Supabase 连接。',
        supa_status_connected: '已连接并同步', supa_status_disconnected: '未连接', supa_status_invalid: '配置/密钥错误',
        supa_invalid_url: '项目 URL 或密钥格式错误，请检查后重试。',
        supa_conn_failed: '连接失败或密钥无效，请核对 URL 与 Anon Key。',
        supa_saved: 'Supabase 已连接并同步至数据库。', supa_missing: '请先输入项目 URL 和 Anon Key。', supa_ok: '已连接并同步！Supabase 数据库与存储就绪。',
        book_title_ph: '书名', book_author_ph: '作者', book_price_ph: '价格 (RM)', book_desc_ph: '简介',
        book_cover_lbl: '书籍封面 (JPG/PNG/WEBP)', book_preview_lbl: '试读预览图（可选）', book_no_preview: '未选择预览页',
        book_replace_cover: '更换封面', book_upload_cover: '上传封面', book_replace_preview: '更换预览图', book_upload_preview: '上传预览图',
        book_pdf_lbl: 'PDF 电子书（最大 50 MB）', book_private_bucket: '私有存储桶', book_replace_pdf: '更换', book_remove_pdf: '移除',
        book_upload_pdf: '上传 PDF', book_no_pdf: '未附加 PDF', book_uploading: '上传中...',
        book_err_img: '不支持的图片格式，请使用 JPG、PNG 或 WEBP。', book_err_pdf_type: '仅支持 PDF 文件。',
        book_err_pdf_size: 'PDF 文件超过 50 MB 限制。', book_pdf_ready: 'PDF 已就绪，可直接在阅读器中查看。',
        book_updated: '已更新', book_published: '已发布', book_draft: '已存为草稿',
        book_cloud_ok: '已同步至 Supabase 数据库。',
        sql_modal_title: 'Supabase 数据库结构与存储配置',
        sql_modal_note: '请在 Supabase SQL Editor 中运行此 SQL，让书籍、优惠券、通知、收款设置和订单在所有设备上同步。'
      },
      ta: {
        html_lang: 'ta',
        orientation_portrait: 'செங்குத்து',
        orientation_landscape: 'கிடைமட்டம்',
        mode_customer: 'வாடிக்கையாளர்',
        mode_admin: 'நிர்வாகி',
        sql_pwa: 'SQL / PWA',
        notifications: 'அறிவிப்புகள்',
        theme_toggle: 'தீம்',
        close: 'மூடு',
        mark_all_read: 'அனைத்தையும் படி',
        no_notifications: 'அறிவிப்புகள் எதுவும் இல்லை.',
        entry_badge: 'கணக்கு நுழைவு',
        entry_title: 'GlacianBook கணக்கை உருவாக்கவும்',
        entry_sub: 'டிஜிட்டல் புத்தகக் கடையை அணுக முதலில் பதிவு செய்யவும் அல்லது உங்கள் கணக்கில் உள்நுழையவும்.',
        auth_register_tab: 'பதிவு',
        auth_signin_tab: 'உள்நுழை',
        auth_sign_out: 'வெளியேறு',
        auth_guest_demo: 'விருந்தினராக தொடரவும்',
        auth_full_name: 'முழுப் பெயர்',
        auth_email: 'மின்னஞ்சல் முகவரி',
        auth_password: 'கடவுச்சொல்',
        auth_show_password: 'கடவுச்சொல்லைக் காட்டு',
        auth_hide_password: 'கடவுச்சொல்லை மறை',
        auth_submit_register: 'கணக்கை உருவாக்கி உள்ளே செல்',
        auth_submit_login: 'உள்நுழைக',
        auth_err_invalid: 'மின்னஞ்சல் அல்லது கடவுச்சொல் தவறு.',
        auth_err_exists: 'இந்த மின்னஞ்சல் ஏற்கனவே உள்ளது.',
        auth_err_fields: 'அனைத்து விவரங்களையும் நிரப்பவும்.',
        auth_signed_in: 'வெற்றிகரமாக உள்நுழைந்துள்ளீர்கள்.',
        auth_registered: 'கணக்கு உருவாக்கப்பட்டது. GlacianBookDigital-க்கு வரவேற்கிறோம்.',
        auth_signed_out: 'வெளியேறிவிட்டீர்கள்.',
        nav_home: 'முகப்பு', nav_explore: 'தேடல்', nav_library: 'நூலகம்', nav_wishlist: 'விருப்பம்', nav_profile: 'சுயவிவரம்',
        nav_home_short: 'முகப்பு', nav_explore_short: 'தேடல்', nav_library_short: 'நூலகம்', nav_wishlist_short: 'சேமிப்பு', nav_profile_short: 'சுயவிவரம்',
        mob_stats: 'புள்ளிவிவரம்', mob_books: 'புத்தகம்', mob_add: '+ சேர்', mob_vouchers: 'வவுச்சர்', mob_verify: 'சரிபார்',
        hero_title: 'அறிவு வழியைத் திறக்கும், வாசிப்பு எதிர்காலத்தைக் கட்டியெழுப்பும்.',
        hero_sub: 'ஒவ்வொரு பக்கமும் புதிய அறிவைக் கொண்டு வருகிறது. வாசிப்பைப் பழக்கமாக்குங்கள், தொடர்ந்து ஒழுக்கத்தை வளர்த்துக் கொள்ளுங்கள் மற்றும் சிறந்த எதிர்காலத்திற்காக அறிவை மேம்படுத்துங்கள்.',
        search_placeholder: 'தலைப்பு அல்லது ஆசிரியரைத் தேடு...',
        featured: 'சிறப்புப் புத்தகங்கள்',
        view_details: 'விவரம்', buy_now: 'இப்போதே வாங்கு', add_book: '+ புதிய புத்தகம்', save: 'சேமி', saved: 'சேமித்தது',
        read_pdf: 'PDF படி', preview: 'முன்னோட்டம்', free_preview: 'இலவச மாதிரி முன்னோட்டம்',
        reviews_title: 'மதிப்பீடுகள் & விமர்சனம்', your_name: 'உங்கள் பெயர்', post_review: 'விமர்சனம் அனுப்பு', review_placeholder: 'சுருக்கமான விமர்சனம் எழுதுங்கள்...',
        no_reviews_yet: 'இன்னும் விமர்சனங்கள் இல்லை. முதல் விமர்சனத்தைப் பகிரவும்.',
        no_published_books: 'இன்னும் புத்தகங்கள் வெளியிடப்படவில்லை.',
        no_library_books: 'வாங்கிய புத்தகங்கள் எதுவும் இல்லை.', no_wishlist_books: 'உங்கள் விருப்பப் பட்டியல் காலியாக உள்ளது.',
        email_verified: 'கணக்கு செயலில்', orders: 'ஆர்டர்கள்',
        lang_title: 'அமைப்புகள் — மொழி', lang_desc: 'ஆங்கிலம், மலாய், சீனம் அல்லது தமிழைத் தேர்ந்தெடுக்கவும்.',
        lang_open: 'திற', lang_close: 'மூடு', lang_save: 'மொழியைச் சேமி', lang_updated: 'மொழி மாற்றப்பட்டது',
        total_revenue: 'வருவாய்', total_books: 'புத்தகங்கள்', total_customers: 'ஆர்டர்கள்', pending_payments: 'நிலுவை',
        admin_restricted: 'நிர்வாகி அணுகல் இல்லை', admin_restricted_desc: 'புத்தகங்கள், வவுச்சர்கள் மற்றும் கட்டணங்களை நிர்வகிக்க நிர்வாகி கணக்கில் உள்நுழையவும்.',
        tab_dashboard: 'முகப்பு', tab_books: 'புத்தகங்கள்', tab_add_book: 'புத்தகம் சேர்', tab_vouchers: 'வவுச்சர்கள்',
        tab_notices: 'அறிவிப்புகள்', tab_payment_settings: 'கட்டண அமைப்பு', tab_payments: 'சரிபார்',
        cat_all: 'அனைத்தும்', cat_architecture: 'கட்டமைப்பு', cat_security: 'பாதுகாப்பு', cat_design: 'வடிவமைப்பு', cat_business: 'வணிகம்', cat_ai: 'AI & தரவு',
        status_published: 'வெளியானது', status_draft: 'வரைவு', status_active: 'செயலில்', status_inactive: 'முடக்கம்', status_expired: 'காலாவதி',
        edit: 'திருத்து', delete: 'நீக்கு', hide_draft: 'மறை (வரைவு)', publish: 'வெளியிடு', cancel_edit: 'ரத்து செய்', save_changes: 'மாற்றங்களைச் சேமி', publish_book: 'புத்தகத்தை வெளியிடு',
        checkout_title: 'Checkout', order_id: 'ஆர்டர் எண்', verification_code: 'சரிபார்ப்புக் குறியீடு', book_label: 'புத்தகம்',
        bank_details: 'வங்கிப் பரிமாற்ற விவரம்', no_qr: 'QR அமைக்கப்படவில்லை', customer_name: 'வாடிக்கையாளர் பெயர்', customer_phone: 'தொலைபேசி எண்', email_placeholder: 'மின்னஞ்சல்',
        qr_payment_label: 'QR கட்டணம் (DuitNow)', qr_view_full: 'முழுதாகப் பார்', qr_download: 'QR சேமி / பதிவிறக்கு', qr_downloaded: 'QR குறியீடு பதிவிறக்கப்பட்டது.',
        pay_bank: 'வங்கிப் பரிமாற்றம்', pay_qr: 'QR கட்டணம்', submit_whatsapp: 'Hantar Pesanan & Resit ke WhatsApp',
        proof_title: 'Bukti Pembayaran',
        proof_upload_btn: 'Upload Gambar Resit',
        proof_change_btn: 'Tukar Gambar',
        proof_remove_btn: 'Buang',
        proof_required: 'Sila muat naik bukti pembayaran (JPG, JPEG, PNG அல்லது PDF) sebelum menghantar pesanan.',
        proof_invalid_type: 'Format tidak disokong. Sila pilih fail JPG, JPEG, PNG atau PDF.',
        proof_duplicate_order: 'இந்தப் புத்தகத்திற்கான ஆர்டர் ஏற்கனவே நிலுவையில் (PENDING) உள்ளது.',
        proof_pending_send_toast: 'Pesanan disimpan (Pending Verification). Sila tekan Send di WhatsApp untuk menghantar mesej & resit.',
        have_voucher: 'வவுச்சர் குறியீடு உள்ளதா?', voucher_placeholder: 'வவுச்சர் குறியீட்டை உள்ளிடவும்',
        apply_voucher: 'வவுச்சர் சேர்', remove_voucher: 'நீக்கு', original_price: 'அசல் விலை', discount_label: 'தள்ளுபடி', total_payment: 'மொத்தக் கட்டணம்',
        approve_payment: 'கட்டணத்தை ஏற்றுக்கொள்', reject_payment: 'நிராகரி',
        reader_prev: 'முந்தைய', reader_next: 'அடுத்த',
        reader_note: 'இந்தப் புத்தகத்திற்கு PDF கோப்பு இன்னும் இணைக்கப்படவில்லை.',
        toast_saved_wish: 'விருப்பப் பட்டியலில் சேமிக்கப்பட்டது', toast_removed_wish: 'பட்டியலிலிருந்து நீக்கப்பட்டது',
        toast_order_created: 'ஆர்டர் உருவாக்கப்பட்டது',
        toast_approved: 'ஆர்டர் ஏற்கப்பட்டது', toast_rejected: 'ஆர்டர் நிராகரிக்கப்பட்டது',
        toast_order_deleted: 'ஆர்டர் நீக்கப்பட்டது.',
        toast_book_deleted: 'புத்தகம் நீக்கப்பட்டது.',
        voucher_err_empty: 'வவுச்சர் குறியீட்டை உள்ளிடவும்.', voucher_err_invalid: 'தவறான வவுச்சர் குறியீடு.',
        voucher_err_inactive: 'இந்த வவுச்சர் செயலில் இல்லை.', voucher_err_expired: 'இந்த வவுச்சர் காலாவதியாகிவிட்டது.',
        voucher_err_limit: 'பயன்பாட்டு வரம்பு முடிந்துவிட்டது.', voucher_err_ineligible: 'இந்தப் புத்தகத்திற்கு வவுச்சர் பொருந்தாது.',
        voucher_ok: 'வவுச்சர் பொருந்தியது.',
        vch_total: 'மொத்த வவுச்சர்கள்', vch_active: 'செயலில்', vch_expired: 'காலாவதி', vch_redemptions: 'மொத்தப் பயன்பாடு',
        vch_create: 'வவுச்சர் உருவாக்கு', vch_edit: 'வவுச்சர் திருத்து', vch_name: 'வவுச்சர் பெயர்', vch_code: 'வவுச்சர் குறியீடு', vch_desc: 'விளக்கம்',
        vch_pct: 'சதவீதம் (%)', vch_fixed: 'நிலையான தொகை (RM)', vch_value: 'தள்ளுபடி மதிப்பு', vch_min: 'குறைந்தபட்சக் கொள்முதல் (RM)', vch_max: 'அதிகபட்சத் தள்ளுபடி (RM)',
        vch_limit: 'பயன்பாட்டு வரம்பு', vch_applicable: 'பொருந்தும் புத்தகங்கள்', vch_select_all: 'அனைத்தையும் தேர்', vch_deselect_all: 'அனைத்தையும் நீக்கு',
        vch_all_books: 'அனைத்துப் புத்தகங்கள்', vch_selected_fmt: '{n} தேர்ந்தெடுக்கப்பட்டது', vch_used_fmt: 'பயன்பாடு {u}/{l}', vch_exp_fmt: 'முடிவு {d}',
        vch_list: 'வவுச்சர் பட்டியல்', vch_history: 'வவுச்சர் வரலாறு', vch_no_history: 'பயன்பாட்டு வரலாறு இல்லை.', vch_activate: 'இயக்கு', vch_deactivate: 'முடக்கு',
        vch_dup: 'வவுச்சர் குறியீடு ஏற்கனவே உள்ளது.', vch_created: 'வவுச்சர் உருவாக்கப்பட்டது', vch_updated: 'வவுச்சர் புதுப்பிக்கப்பட்டது', vch_deleted: 'வவுச்சர் நீக்கப்பட்டது.',
        notice_title_heading: 'மணி அறிவிப்பு / தகவல் அனுப்பு', notice_title_ph: 'அறிவிப்புத் தலைப்பு',
        notice_msg_ph: 'மணி ஐகானில் தோன்றும் தகவலை எழுதுங்கள்...', notice_publish: 'அறிவிப்பை வெளியிடு',
        notice_sent: 'அனுப்பிய அறிவிப்புகள்', notice_deleted: 'அறிவிப்பு நீக்கப்பட்டது.', notice_toast: 'அறிவிப்பு அனுப்பப்பட்டது.',
        pay_heading: 'கட்டண அமைப்பு (வங்கி & QR)', pay_bank_ph: 'வங்கியின் பெயர்', pay_acc_ph: 'வங்கிக் கணக்கு எண்',
        pay_holder_ph: 'கணக்கு வைத்திருப்பவர் பெயர்', pay_note_ph: 'பரிமாற்றக் குறிப்பு', pay_qr_heading: 'QR கட்டணப் படம் (JPG/PNG/WEBP)',
        pay_remove_qr: 'QR நீக்கு', pay_replace_qr: 'QR மாற்று', pay_upload_qr: 'QR பதிவேற்று', pay_save: 'கட்டண அமைப்பைச் சேமி', pay_saved: 'கட்டண அமைப்பு சேமிக்கப்பட்டது.',
        supa_heading: 'Supabase தரவுத்தள ஒத்திசைவு', supa_url: 'Supabase URL', supa_key: 'Supabase Anon Key', supa_save: 'சேமி & ஒத்திசை', supa_test: 'சோதி',
        supa_disconnect: 'இணைப்பைத் துண்டி', supa_disconnected: 'Supabase இணைப்பு துண்டிக்கப்பட்டது.',
        supa_status_connected: 'இணைக்கப்பட்டது', supa_status_disconnected: 'இணைக்கப்படவில்லை', supa_status_invalid: 'தவறான குறியீடு',
        supa_invalid_url: 'தவறான URL அல்லது Key. Supabase விவரங்களைச் சரிபார்க்கவும்.',
        supa_conn_failed: 'இணைப்பு தோல்வி அல்லது தவறான Key. மீண்டும் சரிபார்க்கவும்.',
        supa_saved: 'Supabase இணைக்கப்பட்டு ஒத்திசைக்கப்பட்டது.', supa_missing: 'URL மற்றும் Anon Key இரண்டையும் உள்ளிடவும்.', supa_ok: 'இணைக்கப்பட்டது! தரவுத்தளம் தயார்.',
        book_title_ph: 'புத்தகத் தலைப்பு', book_author_ph: 'ஆசிரியர்', book_price_ph: 'விலை (RM)', book_desc_ph: 'விளக்கம்',
        book_cover_lbl: 'அட்டைப்படம் (JPG/PNG/WEBP)', book_preview_lbl: 'முன்னோட்டப் படம் (விருப்பம்)', book_no_preview: 'மாதிரி பக்கம் இல்லை',
        book_replace_cover: 'அட்டைப்படம் மாற்று', book_upload_cover: 'அட்டைப்படம் பதிவேற்று', book_replace_preview: 'முன்னோட்டம் மாற்று', book_upload_preview: 'முன்னோட்டம் பதிவேற்று',
        book_pdf_lbl: 'PDF புத்தகக் கோப்பு (அதிகம் 50 MB)', book_private_bucket: 'தனிப்பட்ட சேமிப்பு', book_replace_pdf: 'மாற்று', book_remove_pdf: 'நீக்கு',
        book_upload_pdf: 'PDF பதிவேற்று', book_no_pdf: 'PDF இணைக்கப்படவில்லை', book_uploading: 'பதிவேற்றம்...',
        book_err_img: 'JPG, PNG அல்லது WEBP மட்டுமே ஏற்கப்படும்.', book_err_pdf_type: 'PDF கோப்புகள் மட்டுமே ஏற்கப்படும்.',
        book_err_pdf_size: 'PDF 50 MB வரம்பைத் தாண்டிவிட்டது.', book_pdf_ready: 'PDF வாசிப்பானில் தயாராக உள்ளது.',
        book_updated: 'புதுப்பிக்கப்பட்டது', book_published: 'வெளியிடப்பட்டது', book_draft: 'வரைவாகச் சேமிக்கப்பட்டது',
        book_cloud_ok: 'Supabase தரவுத்தளத்துடன் ஒத்திசைக்கப்பட்டது.',
        sql_modal_title: 'Supabase தரவுத்தளத் திட்டம்',
        sql_modal_note: 'அனைத்து சாதனங்களிலும் புத்தகங்கள் மற்றும் ஆர்டர்கள் தெரிய Supabase SQL Editor-இல் இந்த SQL-ஐ இயக்கவும்.'
      }
    };

    const CATEGORY_KEYS = {
      'All': 'cat_all',
      'Architecture': 'cat_architecture',
      'Security': 'cat_security',
      'Design': 'cat_design',
      'Business': 'cat_business',
      'AI & Data': 'cat_ai'
    };

    function createDefaultState() {
      return {
        theme: 'dark',
        lang: 'en',
        langDrawerOpen: false,
        pendingLang: 'en',
        authView: 'register',
        showRegPassword: false,
        showLoginPassword: false,
        guestDemo: false,
        authError: '',
        session: null,
        accounts: [
          {
            id: 'acct-admin-seed',
            name: 'Glacian Admin',
            email: ADMIN_EMAIL,
            passwordHash: SEEDED_ADMIN_HASH,
            role: 'admin'
          }
        ],
        route: 'home',
        adminTab: 'dashboard',
        search: '',
        category: 'All',
        libraryIds: [],
        wishlistIds: [],
        readerProgress: {},
        profile: { name: '', email: '' },
        reviews: {},
        reader: { open: false, bookId: null, page: 1, totalPages: 12, zoom: 100 },
        supabaseConfig: { url: 'https://fcxllpveqoeomeputrgn.supabase.co', anonKey: 'sb_publishable_kvrzPH1Sbra5RcumTCyA3Q_Q_AYh88y', coversBucket: 'book-covers', pdfsBucket: 'book-pdfs', status: 'connected', statusMessage: '' },
        paymentSettings: { bankName: '', accountNumber: '', accountHolder: '', qrImage: '', paymentNote: '' },
        noticeDraft: { title: '', message: '', audience: 'All Customers' },
        checkoutVoucher: { code: '', result: null },
        checkoutReceipt: { file: null, name: '', mimeType: '', sizeBytes: 0, previewUrl: '', isPdf: false },
        checkoutSubmitting: false,
        voucherDraft: {
          editingId: null, name: '', code: '', description: '',
          discountType: 'percentage', discountValue: '20',
          applyToAll: true, applicableBookIds: [],
          minPurchase: '0', maxDiscount: '0',
          startDate: '2026-01-01', expiryDate: '2027-12-31',
          usageLimit: '100', status: 'active'
        },
        vouchers: [],
        voucherRedemptions: [],
        notifications: [],
        books: [],
        orders: []
      };
    }

    function loadPersistedState() {
      const base = createDefaultState();
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return base;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return base;

        const accounts = Array.isArray(parsed.accounts) && parsed.accounts.length
          ? parsed.accounts.filter(a => a && typeof a.email === 'string' && typeof a.passwordHash === 'string')
          : base.accounts;
        if (!accounts.some(a => String(a.email || '').toLowerCase() === ADMIN_EMAIL)) {
          accounts.unshift(base.accounts[0]);
        }

        const savedLang = SUPPORTED_LANGS.includes(parsed.lang) ? parsed.lang : 'en';

        return {
          ...base,
          theme: parsed.theme === 'light' ? 'light' : 'dark',
          lang: savedLang,
          pendingLang: savedLang,
          authView: parsed.authView === 'login' ? 'login' : 'register',
          guestDemo: Boolean(parsed.guestDemo),
          session: parsed.session && typeof parsed.session.email === 'string' ? parsed.session : null,
          accounts,
          route: ['home', 'explore', 'library', 'wishlist', 'profile', 'admin'].includes(parsed.route) ? parsed.route : 'home',
          adminTab: ['dashboard', 'books', 'add-book', 'vouchers', 'notices', 'payment-settings', 'payments'].includes(parsed.adminTab) ? parsed.adminTab : 'dashboard',
          libraryIds: Array.isArray(parsed.libraryIds) ? parsed.libraryIds : [],
          wishlistIds: Array.isArray(parsed.wishlistIds) ? parsed.wishlistIds : [],
          readerProgress: parsed.readerProgress && typeof parsed.readerProgress === 'object' ? parsed.readerProgress : {},
          profile: parsed.profile && typeof parsed.profile === 'object' ? { name: String(parsed.profile.name || ''), email: String(parsed.profile.email || '') } : { name: '', email: '' },
          reviews: parsed.reviews && typeof parsed.reviews === 'object' ? parsed.reviews : {},
          supabaseConfig: base.supabaseConfig,
          paymentSettings: parsed.paymentSettings && typeof parsed.paymentSettings === 'object' ? { ...base.paymentSettings, ...parsed.paymentSettings } : base.paymentSettings,
          vouchers: Array.isArray(parsed.vouchers) ? parsed.vouchers : [],
          voucherRedemptions: Array.isArray(parsed.voucherRedemptions) ? parsed.voucherRedemptions : [],
          notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
          books: Array.isArray(parsed.books) ? parsed.books : [],
          orders: Array.isArray(parsed.orders) ? parsed.orders : []
        };
      } catch (_err) {
        return base;
      }
    }

    const state = loadPersistedState();

    // --- Supabase Database & Storage Sync Layer ---
    function getActiveSupabase() {
      const cfg = state.supabaseConfig || {};
      const url = String(cfg.url || '').trim().replace(/\/+$/, '');
      const key = String(cfg.anonKey || '').trim();
      const valid = /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url) && key.length >= 16;
      return valid ? { url, key } : null;
    }

    function supaHeaders(key, extra = {}) {
      const headers = {
        apikey: key,
        'Content-Type': 'application/json',
        ...extra
      };
      if (/^eyJ/.test(String(key || ''))) {
        headers.Authorization = `Bearer ${key}`;
      }
      return headers;
    }

    async function supaUpsertRow(table, payload) {
      const sb = getActiveSupabase();
      if (!sb) return false;
      try {
        const res = await fetch(`${sb.url}/rest/v1/${table}?on_conflict=id`, {
          method: 'POST',
          headers: supaHeaders(sb.key, { Prefer: 'resolution=merge-duplicates,return=minimal' }),
          body: JSON.stringify(payload)
        });
        return res.ok;
      } catch (_e) {
        return false;
      }
    }

    async function supaDeleteRow(table, id) {
      const sb = getActiveSupabase();
      if (!sb || !id) return false;
      try {
        const res = await fetch(`${sb.url}/rest/v1/${table}?id=eq.${encodeURIComponent(String(id))}`, {
          method: 'DELETE',
          headers: supaHeaders(sb.key)
        });
        return res.ok;
      } catch (_e) {
        return false;
      }
    }

    async function supaUploadFile(bucket, filePath, dataUrl, contentType) {
      const sb = getActiveSupabase();
      if (!sb || !dataUrl) return '';
      try {
        const bytes = base64DataUrlToUint8Array(dataUrl);
        const cleanPath = String(filePath).replace(/^\/+/, '');
        const uploadHeaders = {
          apikey: sb.key,
          'Content-Type': contentType || 'application/octet-stream',
          'x-upsert': 'true'
        };
        if (/^eyJ/.test(String(sb.key || ''))) {
          uploadHeaders.Authorization = `Bearer ${sb.key}`;
        }
        const res = await fetch(`${sb.url}/storage/v1/object/${encodeURIComponent(bucket)}/${cleanPath}`, {
          method: 'POST',
          headers: uploadHeaders,
          body: bytes
        });
        if (!res.ok) return '';
        return `${sb.url}/storage/v1/object/public/${encodeURIComponent(bucket)}/${cleanPath}`;
      } catch (_e) {
        return '';
      }
    }

    function serializeBookRow(b) {
      return {
        id: b.id,
        title: b.title || '',
        author: b.author || '',
        category: b.category || 'Architecture',
        price: Number(b.price ?? 0),
        discount_price: b.discountPrice ?? null,
        rating: Number(b.rating ?? 5),
        published: isBookPublished(b),
        status: isBookPublished(b) ? 'Published' : 'Draft',
        description: b.description || '',
        cover: b.cover || '',
        preview_image: b.previewImage || '',
        pdf_url: b.pdfUrl || '',
        pdf_meta: b.pdfMeta || null
      };
    }

    function deserializeBookRow(r) {
      return {
        id: r.id,
        title: r.title || '',
        author: r.author || '',
        category: r.category || 'Architecture',
        price: Number(r.price ?? 0),
        discountPrice: r.discount_price != null ? Number(r.discount_price) : null,
        rating: Number(r.rating ?? 5),
        published: typeof r.published === 'boolean' ? r.published : String(r.status || 'Published').toLowerCase() === 'published',
        status: r.status || (r.published ? 'Published' : 'Draft'),
        description: r.description || '',
        cover: r.cover || '',
        previewImage: r.preview_image || '',
        pdfUrl: r.pdf_url || '',
        pdfDataUrl: r.pdf_url || '',
        pdfMeta: r.pdf_meta || null
      };
    }

    function serializeOrderRow(o) {
      return {
        id: o.id,
        code: o.code || '',
        customer: o.customer || '',
        phone: o.phone || '',
        email: o.email || '',
        book_id: o.bookId || '',
        book_title: o.bookTitle || '',
        original_amount: Number(o.originalAmount ?? o.amount ?? 0),
        voucher_code: o.voucherCode || '',
        discount_amount: Number(o.discountAmount ?? 0),
        amount: Number(o.amount ?? 0),
        method: o.method || 'Bank Transfer',
        receipt_name: o.receiptName || '',
        receipt_type: o.receiptType || '',
        status: o.status || 'PENDING',
        verified_at: o.verifiedAt || null
      };
    }

    function deserializeOrderRow(r) {
      return {
        id: r.id,
        code: r.code || '',
        customer: r.customer || '',
        phone: r.phone || '',
        email: r.email || '',
        bookId: r.book_id || '',
        bookTitle: r.book_title || '',
        originalAmount: Number(r.original_amount ?? r.amount ?? 0),
        voucherCode: r.voucher_code || '',
        discountAmount: Number(r.discount_amount ?? 0),
        amount: Number(r.amount ?? 0),
        method: r.method || 'Bank Transfer',
        receiptName: r.receipt_name || '',
        receiptType: r.receipt_type || '',
        receiptPreview: '',
        status: r.status || 'PENDING',
        verifiedAt: r.verified_at || '',
        reason: ''
      };
    }

    async function pullFromSupabase() {
      const sb = getActiveSupabase();
      if (!sb) return false;
      try {
        const [booksRes, ordersRes, vouchersRes, noticesRes, payRes] = await Promise.all([
          fetch(`${sb.url}/rest/v1/books?select=*`, { headers: supaHeaders(sb.key) }),
          fetch(`${sb.url}/rest/v1/orders?select=*`, { headers: supaHeaders(sb.key) }),
          fetch(`${sb.url}/rest/v1/vouchers?select=*`, { headers: supaHeaders(sb.key) }),
          fetch(`${sb.url}/rest/v1/notifications?select=*`, { headers: supaHeaders(sb.key) }),
          fetch(`${sb.url}/rest/v1/payment_settings?select=*&id=eq.default`, { headers: supaHeaders(sb.key) })
        ]);

        if (booksRes.ok) {
          const rows = await booksRes.json();
          if (Array.isArray(rows) && rows.length) {
            state.books = rows.map(deserializeBookRow);
            state.books.forEach(b => {
              if (b.pdfUrl) sessionPdfStore[b.id] = b.pdfUrl;
            });
          }
        }
        if (ordersRes.ok) {
          const rows = await ordersRes.json();
          if (Array.isArray(rows) && rows.length) {
            state.orders = rows.map(deserializeOrderRow);
          }
        }
        if (vouchersRes.ok) {
          const rows = await vouchersRes.json();
          if (Array.isArray(rows) && rows.length) {
            state.vouchers = rows.map(v => ({
              id: v.id,
              name: v.name || '',
              code: v.code || '',
              description: v.description || '',
              discountType: v.discount_type || 'percentage',
              discountValue: Number(v.discount_value ?? 0),
              applyToAll: v.apply_to_all !== false,
              applicableBookIds: Array.isArray(v.applicable_book_ids) ? v.applicable_book_ids : [],
              minPurchase: Number(v.min_purchase ?? 0),
              maxDiscount: Number(v.max_discount ?? 0),
              startDate: v.start_date || '2026-01-01',
              expiryDate: v.expiry_date || '2027-12-31',
              usageLimit: Number(v.usage_limit ?? 100),
              usageCount: Number(v.usage_count ?? 0),
              status: v.status || 'active'
            }));
          }
        }
        if (noticesRes.ok) {
          const rows = await noticesRes.json();
          if (Array.isArray(rows) && rows.length) {
            state.notifications = rows.map(n => ({
              id: n.id,
              title: n.title || '',
              text: n.text || '',
              audience: n.audience || 'All Customers',
              createdAt: n.created_at || getTodayIso(),
              read: Boolean(n.read)
            }));
          }
        }
        if (payRes.ok) {
          const rows = await payRes.json();
          if (Array.isArray(rows) && rows[0]) {
            state.paymentSettings = {
              bankName: rows[0].bank_name || state.paymentSettings.bankName || '',
              accountNumber: rows[0].account_number || state.paymentSettings.accountNumber || '',
              accountHolder: rows[0].account_holder || state.paymentSettings.accountHolder || '',
              qrImage: rows[0].qr_image || state.paymentSettings.qrImage || '',
              paymentNote: rows[0].payment_note || state.paymentSettings.paymentNote || ''
            };
          }
        }
        persistState();
        return true;
      } catch (_e) {
        return false;
      }
    }

    function persistState() {
      try {
        const snapshot = {
          theme: state.theme,
          lang: state.lang,
          authView: state.authView,
          guestDemo: state.guestDemo,
          session: state.session,
          accounts: state.accounts,
          route: state.route,
          adminTab: state.adminTab,
          libraryIds: state.libraryIds,
          wishlistIds: state.wishlistIds,
          readerProgress: state.readerProgress,
          profile: state.profile,
          reviews: state.reviews,
          supabaseConfig: state.supabaseConfig,
          paymentSettings: state.paymentSettings,
          vouchers: state.vouchers,
          voucherRedemptions: state.voucherRedemptions,
          notifications: state.notifications,
          books: state.books,
          orders: state.orders
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
      } catch (_err) {
        // Guard against quota or privacy-mode storage errors
      }
    }

    function t(key) {
      const dict = TRANSLATIONS[state.lang] || TRANSLATIONS.en;
      return dict[key] || TRANSLATIONS.en[key] || key;
    }

    function safeCall(fnName, ...args) {
      try {
        const fn = window[fnName];
        if (typeof fn === 'function') return fn(...args);
      } catch (err) {
        toast(err && err.message ? err.message : 'Action failed.');
      }
      return undefined;
    }

    function escapeXml(str) {
      return String(str || '').replace(/[<>&'"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));
    }

    function categoryLabel(cat) {
      return t(CATEGORY_KEYS[cat] || 'cat_all');
    }

    function formatFileSize(bytes) {
      const n = Number(bytes || 0);
      if (n < 1024) return `${n} B`;
      if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
      return `${(n / (1024 * 1024)).toFixed(2)} MB`;
    }

    function getTodayIso() {
      return new Date().toISOString().slice(0, 10);
    }

    function makeCoverSvg(title, author, accent) {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="840" viewBox="0 0 600 840">
        <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#081120"/><stop offset="100%" stop-color="${escapeXml(accent || '#0284c7')}"/></linearGradient></defs>
        <rect width="600" height="840" rx="28" fill="url(#g)"/>
        <circle cx="490" cy="140" r="110" fill="#ffffff" fill-opacity="0.08"/>
        <text x="48" y="92" fill="#7dd3fc" font-family="sans-serif" font-size="22" font-weight="700">GLACIAN PRESS</text>
        <text x="48" y="420" fill="#ffffff" font-family="sans-serif" font-size="44" font-weight="800">${escapeXml(String(title || 'Book').slice(0, 22))}</text>
        <text x="48" y="480" fill="#e2e8f0" font-family="sans-serif" font-size="24">${escapeXml(String(author || '').slice(0, 28))}</text>
      </svg>`;
      return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
    }

    function toast(msg) {
      const root = document.getElementById('toast-root');
      if (!root) return;
      const el = document.createElement('div');
      const isAdmin = isAdminSession();
      el.className = `px-4 py-2.5 rounded-xl bg-navy-900 border ${isAdmin ? 'border-gold-400/50 text-gold-300' : 'border-ice-400/50 text-ice-200'} text-xs sm:text-sm font-bold shadow-2xl`;
      el.textContent = String(msg || '');
      root.appendChild(el);
      setTimeout(() => {
        if (el && el.parentNode) el.parentNode.removeChild(el);
      }, 2600);
    }

    function openModal(html) {
      const root = document.getElementById('modal-root');
      if (!root) return;
      root.innerHTML = html;
      root.classList.remove('hidden');
      root.classList.add('flex');
    }

    function closeModal() {
      const root = document.getElementById('modal-root');
      if (!root) return;
      root.classList.add('hidden');
      root.classList.remove('flex');
      root.innerHTML = '';
    }

    function openQrFullscreen() {
      const qr = state.paymentSettings && state.paymentSettings.qrImage;
      const lb = document.getElementById('qr-lightbox-root');
      if (!qr || !lb) return;
      lb.innerHTML = `
        <div class="w-full max-w-md flex flex-col items-center gap-4">
          <div class="w-full flex items-center justify-between gap-2">
            <span class="text-sm font-extrabold text-gold-300">${t('qr_payment_label')}</span>
            <button type="button" onclick="safeCall('closeQrFullscreen')" class="px-3.5 py-1.5 rounded-xl bg-navy-800 border border-navy-700 text-xs font-extrabold text-white">${t('close')}</button>
          </div>
          <div class="w-full rounded-2xl bg-white p-3 shadow-2xl flex items-center justify-center">
            <img src="${qr}" alt="QR Payment" class="w-full max-h-[68vh] object-contain rounded-xl" />
          </div>
          <button type="button" onclick="safeCall('downloadQrImage')" class="w-full py-3 rounded-xl bg-gold-400 hover:bg-gold-300 text-navy-950 text-sm font-extrabold shadow-xl">
            ${t('qr_download')}
          </button>
        </div>
      `;
      lb.classList.remove('hidden');
      lb.classList.add('flex');
    }

    function closeQrFullscreen() {
      const lb = document.getElementById('qr-lightbox-root');
      if (!lb) return;
      lb.classList.add('hidden');
      lb.classList.remove('flex');
      lb.innerHTML = '';
    }

    function downloadQrImage() {
      const qr = state.paymentSettings && state.paymentSettings.qrImage;
      if (!qr) return;
      const ext = qr.startsWith('data:image/jpeg') ? 'jpg' : (qr.startsWith('data:image/webp') ? 'webp' : 'png');
      const a = document.createElement('a');
      a.href = qr;
      a.download = `GlacianBook-QR-Payment.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast(t('qr_downloaded'));
    }

    function renderEyeIcon(visible) {
      if (visible) {
        return `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"/>
        </svg>`;
      }
      return `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
        <path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
      </svg>`;
    }

    function togglePasswordVisibility(target) {
      const isLogin = target === 'login';
      if (isLogin) {
        state.showLoginPassword = !state.showLoginPassword;
      } else {
        state.showRegPassword = !state.showRegPassword;
      }
      const inputId = isLogin ? 'entry-login-password' : 'entry-reg-password';
      const input = document.getElementById(inputId);
      const btn = document.getElementById(isLogin ? 'btn-toggle-login-pwd' : 'btn-toggle-reg-pwd');
      const isVisible = isLogin ? state.showLoginPassword : state.showRegPassword;

      if (input) {
        input.type = isVisible ? 'text' : 'password';
        input.focus();
      }
      if (btn) {
        btn.innerHTML = renderEyeIcon(isVisible);
        const label = isVisible ? t('auth_hide_password') : t('auth_show_password');
        btn.setAttribute('aria-label', label);
        btn.setAttribute('title', label);
      }
    }

    function isAdminSession() {
      return Boolean(
        state.session &&
        state.session.role === 'admin' &&
        String(state.session.email || '').toLowerCase() === ADMIN_EMAIL
      );
    }

    function hasStoreAccess() {
      return Boolean(state.session || state.guestDemo);
    }

    function returnToEntryAuth(view) {
      state.authView = view === 'login' ? 'login' : 'register';
      state.authError = '';
      state.guestDemo = false;
      closeModal();
      persistState();
      render();
    }

    function handleBrandClick() {
      if (!hasStoreAccess()) {
        state.authView = 'register';
        render();
        return;
      }
      navigate(isAdminSession() ? 'admin' : 'home');
    }

    function handleRegisterSubmit(e) {
      if (e && e.preventDefault) e.preventDefault();
      const name = String(document.getElementById('entry-reg-name')?.value || '').trim();
      const email = String(document.getElementById('entry-reg-email')?.value || '').trim().toLowerCase();
      const password = String(document.getElementById('entry-reg-password')?.value || '');
      if (!name || !email || !password) {
        state.authError = t('auth_err_fields');
        render();
        return;
      }
      if (email === ADMIN_EMAIL || state.accounts.some(a => String(a.email || '').toLowerCase() === email)) {
        state.authError = t('auth_err_exists');
        render();
        return;
      }
      const acct = {
        id: 'acct-cust-' + Date.now(),
        name,
        email,
        passwordHash: hashSecret(password),
        role: 'customer'
      };
      state.accounts.push(acct);
      state.session = { id: acct.id, name: acct.name, email: acct.email, role: 'customer' };
      state.profile = { name: acct.name, email: acct.email };
      state.guestDemo = false;
      state.showRegPassword = false;
      state.authError = '';
      state.route = 'home';
      persistState();
      toast(t('auth_registered'));
      render();
    }

    async function handleLoginSubmit(e) {
      if (e && e.preventDefault) e.preventDefault();
      const email = String(document.getElementById('entry-login-email')?.value || '').trim().toLowerCase();
      const password = String(document.getElementById('entry-login-password')?.value || '');
      const acct = state.accounts.find(a => String(a.email || '').toLowerCase() === email);
      if (!acct || acct.passwordHash !== hashSecret(password)) {
        state.authError = t('auth_err_invalid');
        render();
        return;
      }
      const isAdmin = acct.role === 'admin' && email === ADMIN_EMAIL;
      state.session = { id: acct.id, name: acct.name, email: acct.email, role: isAdmin ? 'admin' : 'customer' };
      state.profile = { name: acct.name, email: acct.email };
      state.guestDemo = false;
      state.showLoginPassword = false;
      state.authError = '';
      state.route = isAdmin ? 'admin' : 'home';
      persistState();
      toast(t('auth_signed_in'));
      render();
      if (getActiveSupabase()) {
        await pullFromSupabase();
        render();
      }
    }

    function signOutAccount() {
      state.session = null;
      state.guestDemo = false;
      state.authView = 'register';
      state.showRegPassword = false;
      state.showLoginPassword = false;
      state.authError = '';
      state.route = 'home';
      state.reader.open = false;
      closeModal();
      persistState();
      toast(t('auth_signed_out'));
      render();
    }

    function toggleTheme() {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      persistState();
      render();
    }

    async function navigate(route) {
      if (!hasStoreAccess()) {
        state.authView = 'register';
        render();
        return;
      }
      if (route === 'admin' && !isAdminSession()) {
        state.authView = 'login';
        state.guestDemo = false;
        toast(t('admin_restricted'));
        render();
        return;
      }
      state.route = route;
      persistState();
      render();
      if (getActiveSupabase()) {
        await pullFromSupabase();
        render();
      }
    }

    function setAdminTab(tab) {
      if (!isAdminSession()) {
        state.authView = 'login';
        state.guestDemo = false;
        render();
        return;
      }
      state.adminTab = tab;
      state.route = 'admin';
      persistState();
      render();
    }

    function isBookPublished(b) {
      if (!b) return false;
      if (typeof b.published === 'boolean') return b.published;
      return String(b.status || 'Published').toLowerCase() === 'published';
    }

    function getPublishedBooks() {
      return (state.books || []).filter(isBookPublished);
    }

    function isVoucherExpired(v) {
      if (!v || !v.expiryDate) return false;
      return String(v.expiryDate) < getTodayIso();
    }

    function evaluateVoucher(codeRaw, book) {
      const code = String(codeRaw || '').trim().toUpperCase();
      if (!code) return { valid: false, reasonKey: 'voucher_err_empty', discountAmount: 0, finalPrice: Number(book?.discountPrice ?? book?.price ?? 0) };
      const v = (state.vouchers || []).find(x => String(x.code || '').toUpperCase() === code);
      if (!v) return { valid: false, reasonKey: 'voucher_err_invalid', discountAmount: 0, finalPrice: Number(book?.discountPrice ?? book?.price ?? 0) };
      if (v.status !== 'active') return { valid: false, reasonKey: 'voucher_err_inactive', discountAmount: 0, finalPrice: Number(book?.discountPrice ?? book?.price ?? 0) };
      if (isVoucherExpired(v)) return { valid: false, reasonKey: 'voucher_err_expired', discountAmount: 0, finalPrice: Number(book?.discountPrice ?? book?.price ?? 0) };
      if (Number(v.usageCount || 0) >= Number(v.usageLimit || 0)) return { valid: false, reasonKey: 'voucher_err_limit', discountAmount: 0, finalPrice: Number(book?.discountPrice ?? book?.price ?? 0) };
      const eligible = Boolean(v.applyToAll) || (Array.isArray(v.applicableBookIds) && v.applicableBookIds.includes(book?.id));
      if (!eligible) return { valid: false, reasonKey: 'voucher_err_ineligible', discountAmount: 0, finalPrice: Number(book?.discountPrice ?? book?.price ?? 0) };

      const basePrice = Math.max(0, Number(book?.discountPrice ?? book?.price ?? 0));
      let discount = v.discountType === 'fixed'
        ? Number(v.discountValue || 0)
        : (basePrice * Number(v.discountValue || 0)) / 100;
      if (Number(v.maxDiscount || 0) > 0) discount = Math.min(discount, Number(v.maxDiscount));
      discount = Math.max(0, Math.min(basePrice, Number(discount.toFixed(2))));
      return { valid: true, voucher: v, discountAmount: discount, finalPrice: Math.max(0, Number((basePrice - discount).toFixed(2))) };
    }

    function toggleWishlist(id) {
      const idx = state.wishlistIds.indexOf(id);
      if (idx >= 0) {
        state.wishlistIds.splice(idx, 1);
        toast(t('toast_removed_wish'));
      } else {
        state.wishlistIds.push(id);
        toast(t('toast_saved_wish'));
      }
      persistState();
      render();
    }

    function openBookDetail(id) {
      const b = (state.books || []).find(x => x.id === id);
      if (!b) return;
      const owned = state.libraryIds.includes(b.id);
      const bookReviews = Array.isArray(state.reviews[b.id]) ? state.reviews[b.id] : [];
      const activeAuthor = (state.session && state.session.name) || state.profile.name || 'Customer';

      openModal(`
        <div class="w-full max-w-xl rounded-2xl bg-navy-900 border border-navy-700 p-5 space-y-4 max-h-[90vh] overflow-y-auto">
          <div class="flex items-start justify-between gap-3">
            <div>
              <div class="text-[11px] font-bold uppercase text-ice-400">${escapeXml(categoryLabel(b.category))}</div>
              <h3 class="text-lg font-extrabold">${escapeXml(b.title)}</h3>
              <div class="text-xs text-slate-400">${escapeXml(b.author)}</div>
            </div>
            <button type="button" onclick="safeCall('closeModal')" class="px-2.5 py-1 rounded-lg bg-navy-800 text-xs font-bold">${t('close')}</button>
          </div>
          <p class="text-sm text-slate-300 leading-relaxed">${escapeXml(b.description || '')}</p>
          <div class="text-lg font-extrabold text-ice-300">RM ${Number(b.discountPrice ?? b.price ?? 0).toFixed(2)}</div>
          <div class="flex flex-wrap gap-2">
            ${owned
              ? `<button type="button" onclick="safeCall('closeModal');safeCall('openReader','${escapeXml(b.id)}')" class="px-4 py-2.5 rounded-xl read-pdf-btn font-extrabold text-xs">${t('read_pdf')}</button>`
              : `<button type="button" onclick="safeCall('closeModal');safeCall('openCheckout','${escapeXml(b.id)}')" class="px-4 py-2.5 rounded-xl bg-ice-400 hover:bg-ice-300 text-navy-950 font-extrabold text-xs">${t('buy_now')}</button>`
            }
          </div>
          ${b.previewImage ? `
            <div class="space-y-1.5">
              <div class="text-xs font-bold text-slate-300">${t('free_preview')}</div>
              <img src="${b.previewImage}" alt="Preview" class="w-full rounded-xl border border-navy-700 object-cover max-h-60" />
            </div>
          ` : ''}
          <div class="space-y-2.5 pt-2 border-t border-navy-800">
            <div class="text-xs font-extrabold uppercase text-ice-300">${t('reviews_title')} (${bookReviews.length})</div>
            <div class="grid grid-cols-3 gap-2">
              <input readonly value="${escapeXml(activeAuthor)}" aria-label="${t('your_name')}" class="col-span-2 px-3 py-2 rounded-xl bg-navy-950 border border-navy-800 text-xs text-slate-300" />
              <select id="rev-rating" class="px-2.5 py-2 rounded-xl bg-navy-950 border border-navy-800 text-xs">
                <option value="5">5 / 5</option>
                <option value="4">4 / 5</option>
                <option value="3">3 / 5</option>
                <option value="2">2 / 5</option>
                <option value="1">1 / 5</option>
              </select>
            </div>
            <textarea id="rev-comment" rows="2" placeholder="${t('review_placeholder')}" class="w-full px-3 py-2 rounded-xl bg-navy-950 border border-navy-800 text-xs"></textarea>
            <button type="button" onclick="safeCall('submitReview','${escapeXml(b.id)}')" class="w-full py-2 rounded-xl bg-navy-800 hover:bg-navy-700 border border-ice-400/30 text-xs font-extrabold text-ice-200">${t('post_review')}</button>
            <div class="space-y-2">
              ${bookReviews.length ? bookReviews.map(r => `
                <div class="p-3 rounded-xl bg-navy-950 border border-navy-800 text-xs space-y-1">
                  <div class="flex items-center justify-between gap-2">
                    <span class="font-bold text-slate-200">${escapeXml(r.author)} <span class="text-ice-400">${escapeXml(String(r.rating))}/5</span></span>
                    ${r.isUserReview ? `<button type="button" onclick="safeCall('deleteReview','${escapeXml(b.id)}','${escapeXml(r.id)}')" class="text-[11px] text-rose-300 font-bold">${t('delete')}</button>` : ''}
                  </div>
                  <div class="text-slate-300">${escapeXml(r.comment)}</div>
                </div>
              `).join('') : `<div class="text-xs text-slate-500 py-2">${t('no_reviews_yet')}</div>`}
            </div>
          </div>
        </div>
      `);
    }

    function submitReview(bookId) {
      const comment = String(document.getElementById('rev-comment')?.value || '').trim();
      const rating = Number(document.getElementById('rev-rating')?.value || 5);
      if (!comment) return;
      const author = (state.session && state.session.name) || state.profile.name || 'Customer';
      if (!Array.isArray(state.reviews[bookId])) state.reviews[bookId] = [];
      state.reviews[bookId].unshift({ id: 'rev-' + Date.now(), author, rating, comment, isUserReview: true });
      persistState();
      openBookDetail(bookId);
    }

    function deleteReview(bookId, revId) {
      if (!Array.isArray(state.reviews[bookId])) return;
      state.reviews[bookId] = state.reviews[bookId].filter(r => r.id !== revId);
      persistState();
      openBookDetail(bookId);
    }

    function openCheckout(bookId) {
      const b = (state.books || []).find(x => x.id === bookId);
      if (!b) return;
      state.checkoutVoucher = { code: '', result: null };
      state.checkoutReceipt = { file: null, name: '', mimeType: '', sizeBytes: 0, previewUrl: '', isPdf: false };
      state.checkoutSubmitting = false;
      const defaultName = (state.session && state.session.name) || state.profile.name || '';
      const defaultEmail = (state.session && state.session.email) || state.profile.email || '';
      const ps = state.paymentSettings || {};

      openModal(`
        <div id="checkout-modal-card" class="w-full max-w-lg rounded-2xl bg-navy-900 border border-gold-400/35 p-5 space-y-4 max-h-[90vh] overflow-y-auto">
          <div class="flex items-center justify-between">
            <h3 class="font-extrabold text-base text-gold-300">${t('checkout_title')}</h3>
            <button type="button" onclick="safeCall('closeModal')" class="px-2.5 py-1 rounded-lg bg-navy-800 border border-navy-700 text-xs font-bold">${t('close')}</button>
          </div>
          <div class="p-3 rounded-xl bg-navy-950 border border-navy-800 text-xs space-y-1.5">
            <div class="font-bold text-slate-200">${t('book_label')}: ${escapeXml(b.title)}</div>
            <div class="text-gold-300 font-mono">RM ${Number(b.discountPrice ?? b.price ?? 0).toFixed(2)}</div>
            ${ps.bankName ? `<div class="text-slate-300">${t('bank_details')}: <span class="font-semibold">${escapeXml(ps.bankName)}</span> • <span class="font-mono">${escapeXml(ps.accountNumber || '')}</span></div>` : ''}
            ${ps.accountHolder ? `<div class="text-slate-400">${escapeXml(ps.accountHolder)}</div>` : ''}
            ${ps.paymentNote ? `<div class="text-[11px] text-slate-400 italic">${escapeXml(ps.paymentNote)}</div>` : ''}
          </div>
          ${ps.qrImage ? `
            <div class="rounded-xl bg-navy-950 border border-gold-400/35 p-3.5 space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-extrabold text-gold-300">${t('qr_payment_label')}</span>
                <button type="button" onclick="safeCall('openQrFullscreen')" class="px-2.5 py-1 rounded-lg bg-navy-800 hover:bg-navy-700 border border-gold-400/30 text-[11px] font-bold text-gold-300">
                  ${t('qr_view_full')}
                </button>
              </div>
              <div onclick="safeCall('openQrFullscreen')" class="w-full flex justify-center bg-white p-2.5 rounded-xl cursor-pointer hover:opacity-95 transition">
                <img src="${ps.qrImage}" alt="QR Payment" class="w-44 h-44 object-contain rounded-lg" />
              </div>
              <button type="button" onclick="safeCall('downloadQrImage')" class="w-full py-2.5 rounded-xl bg-navy-800 hover:bg-navy-700 border border-gold-400/40 text-xs font-extrabold text-gold-300 transition">
                ${t('qr_download')}
              </button>
            </div>
          ` : ''}
          <div class="space-y-2">
            <div class="text-xs font-bold text-slate-300">${t('have_voucher')}</div>
            <div class="flex gap-2">
              <input id="chk-voucher-code" placeholder="${t('voucher_placeholder')}" class="flex-1 px-3 py-2 rounded-xl bg-navy-950 border border-navy-700 text-xs uppercase font-mono" />
              <button type="button" onclick="safeCall('applyCheckoutVoucher','${escapeXml(b.id)}')" class="px-3.5 py-2 rounded-xl bg-gold-400 hover:bg-gold-300 text-navy-950 text-xs font-extrabold">${t('apply_voucher')}</button>
            </div>
            <div id="chk-voucher-msg" class="text-xs text-slate-400"></div>
          </div>
          <form onsubmit="safeCall('submitManualOrder',event,'${escapeXml(b.id)}')" class="space-y-3">
            <input id="chk-name" required value="${escapeXml(defaultName)}" placeholder="${t('customer_name')}" class="w-full px-3.5 py-2.5 rounded-xl bg-navy-950 border border-navy-700 text-sm" />
            <input id="chk-phone" type="tel" required placeholder="${t('customer_phone')}" class="w-full px-3.5 py-2.5 rounded-xl bg-navy-950 border border-navy-700 text-sm" />
            <input id="chk-email" type="email" required value="${escapeXml(defaultEmail)}" placeholder="${t('email_placeholder')}" class="w-full px-3.5 py-2.5 rounded-xl bg-navy-950 border border-navy-700 text-sm" />
            <select id="chk-method" class="w-full px-3.5 py-2.5 rounded-xl bg-navy-950 border border-navy-700 text-sm">
              <option value="Bank Transfer">${t('pay_bank')}</option>
              <option value="DuitNow QR">${t('pay_qr')}</option>
            </select>

            <div class="rounded-xl bg-navy-950 border border-gold-400/35 p-3.5 space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-extrabold text-gold-300">${t('proof_title')} *</span>
                <div id="chk-proof-actions" class="hidden items-center gap-1.5">
                  <label class="px-2.5 py-1 rounded-lg bg-navy-800 hover:bg-navy-700 border border-gold-400/30 text-[11px] font-bold text-gold-300 cursor-pointer">
                    ${t('proof_change_btn')}
                    <input id="chk-proof-replace-input" type="file" accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf" onchange="safeCall('handleCheckoutReceiptSelect',this)" class="hidden" />
                  </label>
                  <button type="button" onclick="safeCall('removeCheckoutReceipt')" class="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-[11px] font-bold text-rose-300">${t('proof_remove_btn')}</button>
                </div>
              </div>

              <label id="chk-proof-upload-label" class="block w-full text-center py-2.5 px-3 rounded-xl bg-navy-800 hover:bg-navy-700 border border-dashed border-gold-400/50 text-xs font-extrabold text-gold-300 cursor-pointer transition">
                ${t('proof_upload_btn')}
                <input id="chk-proof-input" type="file" accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf" onchange="safeCall('handleCheckoutReceiptSelect',this)" class="hidden" />
              </label>

              <div id="chk-proof-preview" class="hidden rounded-xl bg-navy-900 border border-navy-800 p-2.5 space-y-2">
                <div id="chk-proof-visual"></div>
                <div id="chk-proof-filename" class="text-xs font-mono text-slate-200 truncate"></div>
              </div>

              <div id="chk-proof-error" class="hidden text-xs font-semibold text-rose-300"></div>
            </div>

            <button id="chk-submit-btn" type="submit" class="w-full py-3 rounded-xl bg-gold-400 hover:bg-gold-300 disabled:opacity-50 text-navy-950 font-extrabold text-sm transition">${t('submit_whatsapp')}</button>
          </form>
        </div>
      `);
    }

    function updateCheckoutReceiptUi() {
      const r = state.checkoutReceipt || {};
      const uploadLabel = document.getElementById('chk-proof-upload-label');
      const actionsBox = document.getElementById('chk-proof-actions');
      const previewBox = document.getElementById('chk-proof-preview');
      const visualBox = document.getElementById('chk-proof-visual');
      const nameBox = document.getElementById('chk-proof-filename');
      const errBox = document.getElementById('chk-proof-error');

      if (!r.file) {
        if (uploadLabel) uploadLabel.classList.remove('hidden');
        if (actionsBox) { actionsBox.classList.add('hidden'); actionsBox.classList.remove('flex'); }
        if (previewBox) previewBox.classList.add('hidden');
        if (visualBox) visualBox.innerHTML = '';
        if (nameBox) nameBox.textContent = '';
        return;
      }

      if (errBox) { errBox.classList.add('hidden'); errBox.textContent = ''; }
      if (uploadLabel) uploadLabel.classList.add('hidden');
      if (actionsBox) { actionsBox.classList.remove('hidden'); actionsBox.classList.add('flex'); }
      if (previewBox) previewBox.classList.remove('hidden');
      if (nameBox) nameBox.textContent = `${r.name} (${formatFileSize(r.sizeBytes)})`;

      if (visualBox) {
        if (r.isPdf) {
          visualBox.innerHTML = `<div class="px-3 py-4 rounded-lg bg-navy-950 border border-navy-800 text-center text-xs font-mono text-gold-300">PDF • ${escapeXml(r.name)}</div>`;
        } else if (r.previewUrl) {
          visualBox.innerHTML = `<img src="${r.previewUrl}" alt="Resit" class="w-full max-h-52 object-contain rounded-lg bg-navy-950 border border-navy-800" />`;
        }
      }
    }

    function handleCheckoutReceiptSelect(input) {
      const file = input && input.files && input.files[0];
      const errBox = document.getElementById('chk-proof-error');
      if (!file) return;

      const mime = String(file.type || '').toLowerCase();
      const lowerName = String(file.name || '').toLowerCase();
      const isImage = ['image/jpeg', 'image/jpg', 'image/png'].includes(mime) || /\.(jpe?g|png)$/i.test(lowerName);
      const isPdf = mime === 'application/pdf' || lowerName.endsWith('.pdf');

      if (!isImage && !isPdf) {
        if (errBox) {
          errBox.textContent = t('proof_invalid_type');
          errBox.classList.remove('hidden');
        }
        input.value = '';
        return;
      }

      const resolvedMime = isPdf ? 'application/pdf' : (mime === 'image/png' || lowerName.endsWith('.png') ? 'image/png' : 'image/jpeg');
      const reader = new FileReader();
      reader.onload = () => {
        state.checkoutReceipt = {
          file,
          name: file.name,
          mimeType: resolvedMime,
          sizeBytes: file.size,
          previewUrl: isPdf ? '' : String(reader.result || ''),
          isPdf
        };
        updateCheckoutReceiptUi();
      };
      reader.readAsDataURL(file);
    }

    function removeCheckoutReceipt() {
      state.checkoutReceipt = { file: null, name: '', mimeType: '', sizeBytes: 0, previewUrl: '', isPdf: false };
      const i1 = document.getElementById('chk-proof-input');
      const i2 = document.getElementById('chk-proof-replace-input');
      if (i1) i1.value = '';
      if (i2) i2.value = '';
      updateCheckoutReceiptUi();
    }

    function buildWhatsAppOrderMessage({ customer, phone, orderId, bookTitle, originalPrice, voucherCode, discountAmount, finalPrice, method }) {
      return [
        '🛒 PESANAN BAHARU – GLACIANBOOKDIGITAL',
        '',
        'Assalamualaikum Admin.',
        '',
        'Saya ingin membuat pengesahan pembelian buku digital.',
        '',
        '👤 MAKLUMAT PELANGGAN',
        `Nama: ${customer}`,
        `No. Telefon: ${phone}`,
        '',
        '📚 MAKLUMAT PESANAN',
        `Order ID: ${orderId}`,
        `Nama Buku: ${bookTitle}`,
        '',
        '💰 MAKLUMAT PEMBAYARAN',
        `Harga Asal: RM${Number(originalPrice).toFixed(2)}`,
        `Kod Baucar: ${voucherCode || '-'}`,
        `Diskaun: RM${Number(discountAmount).toFixed(2)}`,
        `Jumlah Dibayar: RM${Number(finalPrice).toFixed(2)}`,
        '',
        `🏦 Kaedah Pembayaran: ${method}`,
        '',
        '📎 Bukti pembayaran telah disertakan bersama perkongsian ini.',
        '',
        'Mohon pihak admin menyemak dan mengesahkan pembayaran saya.',
        '',
        'Terima kasih.',
        'GlacianBookDigital 💛'
      ].join('\n');
    }

    function applyCheckoutVoucher(bookId) {
      const b = (state.books || []).find(x => x.id === bookId);
      const code = String(document.getElementById('chk-voucher-code')?.value || '').trim().toUpperCase();
      const res = evaluateVoucher(code, b);
      state.checkoutVoucher = { code, result: res };
      const msg = document.getElementById('chk-voucher-msg');
      if (!msg) return;
      if (res.valid) {
        msg.className = 'text-xs text-emerald-400 font-semibold';
        msg.textContent = `${t('voucher_ok')} -RM ${res.discountAmount.toFixed(2)} -> RM ${res.finalPrice.toFixed(2)}`;
      } else {
        msg.className = 'text-xs text-rose-300';
        msg.textContent = t(res.reasonKey);
      }
    }

    async function submitManualOrder(e, bookId) {
      if (e && e.preventDefault) e.preventDefault();
      if (state.checkoutSubmitting) return;

      const b = (state.books || []).find(x => x.id === bookId);
      if (!b) return;

      const customer = String(document.getElementById('chk-name')?.value || '').trim();
      const phone = String(document.getElementById('chk-phone')?.value || '').trim();
      const email = String(document.getElementById('chk-email')?.value || '').trim();
      const method = String(document.getElementById('chk-method')?.value || 'Bank Transfer');
      const errBox = document.getElementById('chk-proof-error');
      const submitBtn = document.getElementById('chk-submit-btn');

      if (!customer || !phone || !email) {
        toast(t('auth_err_fields'));
        return;
      }

      const receipt = state.checkoutReceipt;
      if (!receipt || !receipt.file) {
        if (errBox) {
          errBox.textContent = t('proof_required');
          errBox.classList.remove('hidden');
        }
        toast(t('proof_required'));
        return;
      }

      const duplicatePending = (state.orders || []).some(o =>
        o.status === 'PENDING' &&
        o.bookId === b.id &&
        String(o.email || '').toLowerCase() === email.toLowerCase()
      );
      if (duplicatePending) {
        if (errBox) {
          errBox.textContent = t('proof_duplicate_order');
          errBox.classList.remove('hidden');
        }
        toast(t('proof_duplicate_order'));
        return;
      }

      state.checkoutSubmitting = true;
      if (submitBtn) submitBtn.disabled = true;

      const basePrice = Math.max(0, Number(b.discountPrice ?? b.price ?? 0));
      const vRes = state.checkoutVoucher.result && state.checkoutVoucher.result.valid ? state.checkoutVoucher.result : null;
      const discountAmount = vRes ? vRes.discountAmount : 0;
      const finalAmount = vRes ? vRes.finalPrice : basePrice;
      const orderId = 'ORD-' + Math.floor(10000 + Math.random() * 90000);
      const verifyCode = 'VER-' + Math.floor(1000 + Math.random() * 9000);

      const newOrder = {
        id: orderId,
        code: verifyCode,
        customer,
        phone,
        email,
        bookId: b.id,
        bookTitle: b.title,
        originalAmount: basePrice,
        voucherCode: vRes ? vRes.voucher.code : '',
        discountAmount,
        amount: finalAmount,
        method,
        receiptName: receipt.name,
        receiptType: receipt.mimeType,
        receiptPreview: receipt.previewUrl || '',
        status: 'PENDING',
        reason: ''
      };

      state.orders.unshift(newOrder);

      if (vRes && vRes.voucher) {
        const vObj = state.vouchers.find(x => x.id === vRes.voucher.id);
        if (vObj) {
          vObj.usageCount = Number(vObj.usageCount || 0) + 1;
          await supaUpsertRow('vouchers', {
            id: vObj.id,
            name: vObj.name,
            code: vObj.code,
            description: vObj.description || '',
            discount_type: vObj.discountType,
            discount_value: vObj.discountValue,
            apply_to_all: vObj.applyToAll,
            applicable_book_ids: vObj.applicableBookIds || [],
            min_purchase: vObj.minPurchase || 0,
            max_discount: vObj.maxDiscount || 0,
            start_date: vObj.startDate || '2026-01-01',
            expiry_date: vObj.expiryDate || '2027-12-31',
            usage_limit: vObj.usageLimit || 100,
            usage_count: vObj.usageCount,
            status: vObj.status || 'active'
          });
        }
        state.voucherRedemptions.unshift({
          id: 'red-' + Date.now(),
          voucherId: vRes.voucher.id,
          code: vRes.voucher.code,
          orderId,
          customerEmail: email,
          bookId: b.id,
          bookTitle: b.title,
          originalPrice: basePrice,
          discountAmount,
          finalPrice: finalAmount,
          redeemedAt: new Date().toISOString().slice(0, 16).replace('T', ' ')
        });
      }

      await supaUpsertRow('orders', serializeOrderRow(newOrder));

      const waMessage = buildWhatsAppOrderMessage({
        customer,
        phone,
        orderId,
        bookTitle: b.title,
        originalPrice: basePrice,
        voucherCode: vRes ? vRes.voucher.code : '',
        discountAmount,
        finalPrice: finalAmount,
        method
      });

      state.checkoutVoucher = { code: '', result: null };
      state.checkoutReceipt = { file: null, name: '', mimeType: '', sizeBytes: 0, previewUrl: '', isPdf: false };
      persistState();
      closeModal();
      toast(t('proof_pending_send_toast'));
      render();

      const waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(waMessage)}`;
      const opened = window.open(waUrl, '_blank', 'noopener,noreferrer');
      if (!opened) {
        window.location.href = waUrl;
      }

      setTimeout(() => {
        state.checkoutSubmitting = false;
      }, 1500);
    }

    function openReader(bookId) {
      const b = (state.books || []).find(x => x.id === bookId) || (state.books || [])[0];
      if (!b) return;
      state.reader.open = true;
      state.reader.bookId = b.id;
      state.reader.page = Number(state.readerProgress[b.id] || 1);
      state.reader.zoom = 100;
      render();
    }

    function closeReader() {
      state.reader.open = false;
      closeModal();
      render();
    }

    function stepReader(delta) {
      const next = Math.min(state.reader.totalPages, Math.max(1, state.reader.page + delta));
      state.reader.page = next;
      if (state.reader.bookId) state.readerProgress[state.reader.bookId] = next;
      persistState();
      render();
    }

    function openNotificationsModal() {
      const list = Array.isArray(state.notifications) ? state.notifications : [];
      openModal(`
        <div class="w-full max-w-md rounded-2xl bg-navy-900 border border-navy-700 p-5 space-y-4">
          <div class="flex items-center justify-between">
            <h3 class="font-extrabold text-base">${t('notifications')}</h3>
            <button type="button" onclick="safeCall('closeModal')" class="px-2.5 py-1 rounded-lg bg-navy-800 text-xs font-bold">${t('close')}</button>
          </div>
          <div class="space-y-2 max-h-72 overflow-y-auto">
            ${list.length ? list.map(n => `
              <div class="p-3 rounded-xl bg-navy-950 border border-navy-800 text-xs space-y-1">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-extrabold text-ice-300">${escapeXml(n.title || t('notifications'))}</span>
                  <span class="font-mono text-[10px] text-slate-500">${escapeXml(n.createdAt || '')}</span>
                </div>
                <div class="text-slate-300">${escapeXml(n.text || '')}</div>
              </div>
            `).join('') : `<div class="text-xs text-slate-400 py-4 text-center">${t('no_notifications')}</div>`}
          </div>
          ${list.length ? `<button type="button" onclick="safeCall('markAllNotificationsRead')" class="w-full py-2.5 rounded-xl bg-navy-800 hover:bg-navy-700 text-xs font-bold">${t('mark_all_read')}</button>` : ''}
        </div>
      `);
    }

    function markAllNotificationsRead() {
      state.notifications = (state.notifications || []).map(n => ({ ...n, read: true }));
      persistState();
      openNotificationsModal();
      render();
    }

    function openBlueprintModal() {
      const sql = `-- Jalankan skrip ini di Supabase SQL Editor untuk menyegerakkan semua peranti
create table if not exists public.books (
  id text primary key,
  title text not null,
  author text not null,
  category text not null default 'Architecture',
  price numeric(10,2) not null default 0,
  discount_price numeric(10,2),
  rating numeric(3,1) default 5.0,
  published boolean not null default true,
  status text not null default 'Published',
  description text default '',
  cover text default '',
  preview_image text default '',
  pdf_url text default '',
  pdf_meta jsonb,
  created_at timestamptz default now()
);

create table if not exists public.orders (
  id text primary key,
  code text not null,
  customer text not null,
  phone text default '',
  email text not null,
  book_id text not null,
  book_title text not null,
  original_amount numeric(10,2) not null default 0,
  voucher_code text default '',
  discount_amount numeric(10,2) not null default 0,
  amount numeric(10,2) not null default 0,
  method text default 'Bank Transfer',
  receipt_name text default '',
  receipt_type text default '',
  status text not null default 'PENDING',
  verified_at text,
  created_at timestamptz default now()
);

create table if not exists public.vouchers (
  id text primary key,
  name text not null,
  code text unique not null,
  description text default '',
  discount_type text not null default 'percentage',
  discount_value numeric(10,2) not null default 0,
  apply_to_all boolean not null default true,
  applicable_book_ids jsonb default '[]'::jsonb,
  min_purchase numeric(10,2) default 0,
  max_discount numeric(10,2) default 0,
  start_date text default '2026-01-01',
  expiry_date text default '2027-12-31',
  usage_limit integer not null default 100,
  usage_count integer not null default 0,
  status text not null default 'active'
);

create table if not exists public.notifications (
  id text primary key,
  title text not null,
  text text not null,
  audience text default 'All Customers',
  created_at text,
  read boolean default false
);

create table if not exists public.payment_settings (
  id text primary key default 'default',
  bank_name text default '',
  account_number text default '',
  account_holder text default '',
  qr_image text default '',
  payment_note text default ''
);

insert into public.payment_settings (id) values ('default') on conflict (id) do nothing;

alter table public.books enable row level security;
alter table public.orders enable row level security;
alter table public.vouchers enable row level security;
alter table public.notifications enable row level security;
alter table public.payment_settings enable row level security;

create policy "Allow anon access books" on public.books for all using (true) with check (true);
create policy "Allow anon access orders" on public.orders for all using (true) with check (true);
create policy "Allow anon access vouchers" on public.vouchers for all using (true) with check (true);
create policy "Allow anon access notifications" on public.notifications for all using (true) with check (true);
create policy "Allow anon access payment_settings" on public.payment_settings for all using (true) with check (true);

insert into storage.buckets (id, name, public) values ('book-pdfs', 'book-pdfs', true) on conflict (id) do nothing;
create policy "Allow anon pdf upload/read" on storage.objects for all using (bucket_id = 'book-pdfs') with check (bucket_id = 'book-pdfs');`;
      openModal(`
        <div class="w-full max-w-2xl rounded-2xl bg-navy-900 border border-navy-700 p-5 space-y-3 max-h-[88vh] overflow-y-auto">
          <div class="flex items-center justify-between">
            <h3 class="font-extrabold text-base">${t('sql_modal_title')}</h3>
            <button type="button" onclick="safeCall('closeModal')" class="px-2.5 py-1 rounded-lg bg-navy-800 text-xs font-bold">${t('close')}</button>
          </div>
          <p class="text-xs text-slate-400">${t('sql_modal_note')}</p>
          <pre class="p-3.5 rounded-xl bg-navy-950 border border-navy-800 text-[11px] font-mono text-ice-200 overflow-x-auto">${escapeXml(sql)}</pre>
        </div>
      `);
    }

    function renderEntryAuthGate() {
      const isRegister = state.authView !== 'login';
      return `
        <div class="max-w-md mx-auto py-4 sm:py-8">
          <div class="rounded-3xl bg-navy-900 border border-ice-400/30 p-5 sm:p-7 space-y-5 shadow-2xl">
            <div class="space-y-1.5">
              <div class="inline-flex items-center px-2.5 py-1 rounded-full bg-ice-400/15 border border-ice-400/30 text-[11px] font-extrabold uppercase text-ice-300">
                ${t('entry_badge')}
              </div>
              <h1 class="text-2xl font-extrabold tracking-tight">${t('entry_title')}</h1>
              <p class="text-xs sm:text-sm text-slate-400 leading-relaxed">${t('entry_sub')}</p>
            </div>

            <div class="grid grid-cols-2 gap-1 p-1 rounded-xl bg-navy-950 border border-navy-800 text-xs font-extrabold">
              <button type="button" onclick="state.authView='register';state.authError='';render()" class="py-2.5 rounded-lg transition ${isRegister ? 'bg-ice-400 text-navy-950' : 'text-slate-300 hover:bg-navy-900'}">
                ${t('auth_register_tab')}
              </button>
              <button type="button" onclick="state.authView='login';state.authError='';render()" class="py-2.5 rounded-lg transition ${!isRegister ? 'bg-ice-400 text-navy-950' : 'text-slate-300 hover:bg-navy-900'}">
                ${t('auth_signin_tab')}
              </button>
            </div>

            ${state.authError ? `
              <div class="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs font-semibold">
                ${escapeXml(state.authError)}
              </div>
            ` : ''}

            ${isRegister ? `
              <form onsubmit="safeCall('handleRegisterSubmit',event)" class="space-y-3">
                <input id="entry-reg-name" required placeholder="${t('auth_full_name')}" class="w-full px-3.5 py-3 rounded-xl bg-navy-950 border border-navy-700 text-sm" />
                <input id="entry-reg-email" type="email" required placeholder="${t('auth_email')}" class="w-full px-3.5 py-3 rounded-xl bg-navy-950 border border-navy-700 text-sm" />
                <div class="relative flex items-center">
                  <input id="entry-reg-password" type="${state.showRegPassword ? 'text' : 'password'}" required minlength="6" placeholder="${t('auth_password')}" class="w-full pl-3.5 pr-11 py-3 rounded-xl bg-navy-950 border border-navy-700 text-sm" />
                  <button id="btn-toggle-reg-pwd" type="button" onclick="safeCall('togglePasswordVisibility','register')" aria-label="${state.showRegPassword ? t('auth_hide_password') : t('auth_show_password')}" title="${state.showRegPassword ? t('auth_hide_password') : t('auth_show_password')}" class="absolute right-2 p-2 rounded-lg text-slate-300 hover:text-ice-300 hover:bg-navy-800 transition">
                    ${renderEyeIcon(state.showRegPassword)}
                  </button>
                </div>
                <button type="submit" class="w-full py-3 rounded-xl bg-ice-400 hover:bg-ice-300 text-navy-950 font-extrabold text-sm transition">
                  ${t('auth_submit_register')}
                </button>
              </form>
            ` : `
              <form onsubmit="safeCall('handleLoginSubmit',event)" class="space-y-3">
                <input id="entry-login-email" type="email" required placeholder="${t('auth_email')}" class="w-full px-3.5 py-3 rounded-xl bg-navy-950 border border-navy-700 text-sm" />
                <div class="relative flex items-center">
                  <input id="entry-login-password" type="${state.showLoginPassword ? 'text' : 'password'}" required placeholder="${t('auth_password')}" class="w-full pl-3.5 pr-11 py-3 rounded-xl bg-navy-950 border border-navy-700 text-sm" />
                  <button id="btn-toggle-login-pwd" type="button" onclick="safeCall('togglePasswordVisibility','login')" aria-label="${state.showLoginPassword ? t('auth_hide_password') : t('auth_show_password')}" title="${state.showLoginPassword ? t('auth_hide_password') : t('auth_show_password')}" class="absolute right-2 p-2 rounded-lg text-slate-300 hover:text-ice-300 hover:bg-navy-800 transition">
                    ${renderEyeIcon(state.showLoginPassword)}
                  </button>
                </div>
                <button type="submit" class="w-full py-3 rounded-xl bg-ice-400 hover:bg-ice-300 text-navy-950 font-extrabold text-sm transition">
                  ${t('auth_submit_login')}
                </button>
              </form>
            `}
          </div>
        </div>
      `;
    }

    function renderBookCard(b) {
      const saved = state.wishlistIds.includes(b.id);
      const owned = state.libraryIds.includes(b.id);
      const price = Number(b.discountPrice ?? b.price ?? 0);
      return `
        <article class="rounded-2xl bg-navy-900 border border-navy-800 overflow-hidden flex flex-col">
          <div class="relative aspect-[3/4] bg-navy-800">
            <img src="${b.cover || makeCoverSvg(b.title, b.author, '#0284c7')}" alt="${escapeXml(b.title)}" class="w-full h-full object-cover" />
            <button type="button" onclick="safeCall('toggleWishlist','${escapeXml(b.id)}')" class="cover-save-btn ${saved ? 'is-saved' : ''} absolute top-3 right-3 px-3 py-1 rounded-full text-[11px] font-extrabold border">
              ${saved ? t('saved') : t('save')}
            </button>
          </div>
          <div class="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-3">
            <div class="space-y-1">
              <div class="text-[10px] font-extrabold uppercase text-ice-400">${escapeXml(categoryLabel(b.category))}</div>
              <h3 class="font-extrabold text-sm leading-snug line-clamp-1">${escapeXml(b.title)}</h3>
              <div class="text-xs text-slate-400 truncate">${escapeXml(b.author)}</div>
              <p class="text-xs text-slate-400 line-clamp-2">${escapeXml(b.description || '')}</p>
            </div>
            <div class="space-y-2">
              <div class="flex items-center justify-between gap-2">
                <span class="font-extrabold text-sm text-ice-300">RM ${price.toFixed(0)}</span>
                <button type="button" onclick="safeCall('openBookDetail','${escapeXml(b.id)}')" class="px-3 py-1.5 rounded-xl bg-navy-800 hover:bg-navy-700 text-xs font-bold">${t('view_details')}</button>
              </div>
              ${owned
                ? `<button type="button" onclick="safeCall('openReader','${escapeXml(b.id)}')" class="w-full py-2 rounded-xl read-pdf-btn text-xs font-extrabold">${t('read_pdf')}</button>`
                : `<button type="button" onclick="safeCall('openCheckout','${escapeXml(b.id)}')" class="w-full py-2 rounded-xl bg-ice-400 hover:bg-ice-300 text-navy-950 text-xs font-extrabold">${t('buy_now')}</button>`
              }
            </div>
          </div>
        </article>
      `;
    }

    function renderHome() {
      const books = getPublishedBooks();
      return `
        <div class="space-y-6">
          <section class="hero-compact rounded-3xl bg-gradient-to-br from-navy-900 via-navy-800 to-ice-600/25 border border-ice-400/30 p-5 sm:p-8 space-y-2">
            <h1 class="text-2xl sm:text-4xl font-extrabold tracking-tight">${t('hero_title')}</h1>
            <p class="text-xs sm:text-sm text-slate-300 max-w-2xl">${t('hero_sub')}</p>
          </section>
          <section class="space-y-3">
            <div class="flex items-center justify-between">
              <h2 class="text-lg font-extrabold">${t('featured')}</h2>
              <span class="text-xs font-mono text-slate-400">${books.length}</span>
            </div>
            ${books.length
              ? `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">${books.map(renderBookCard).join('')}</div>`
              : `<div class="rounded-2xl bg-navy-900 border border-navy-800 p-8 text-center text-sm text-slate-400">${t('no_published_books')}</div>`
            }
          </section>
        </div>
      `;
    }

    function renderExplore() {
      const cats = ['All', 'Architecture', 'Security', 'Design', 'Business', 'AI & Data'];
      const q = String(state.search || '').trim().toLowerCase();
      const books = getPublishedBooks().filter(b => {
        const matchCat = state.category === 'All' || b.category === state.category;
        const matchQ = !q || String(b.title || '').toLowerCase().includes(q) || String(b.author || '').toLowerCase().includes(q);
        return matchCat && matchQ;
      });
      return `
        <div class="space-y-4">
          <input value="${escapeXml(state.search)}" oninput="state.search=this.value;render()" placeholder="${t('search_placeholder')}" class="w-full px-4 py-3 rounded-2xl bg-navy-900 border border-navy-700 text-sm" />
          <div class="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            ${cats.map(c => `<button type="button" onclick="state.category='${c}';render()" class="px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 ${state.category === c ? 'bg-ice-400 text-navy-950' : 'bg-navy-900 border border-navy-800 text-slate-300'}">${categoryLabel(c)}</button>`).join('')}
          </div>
          ${books.length
            ? `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">${books.map(renderBookCard).join('')}</div>`
            : `<div class="rounded-2xl bg-navy-900 border border-navy-800 p-8 text-center text-sm text-slate-400">${t('no_published_books')}</div>`
          }
        </div>
      `;
    }

    function renderLibrary() {
      const owned = (state.books || []).filter(b => state.libraryIds.includes(b.id));
      return `
        <div class="space-y-4">
          <h2 class="text-lg font-extrabold">${t('nav_library')}</h2>
          ${owned.length
            ? `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">${owned.map(renderBookCard).join('')}</div>`
            : `<div class="rounded-2xl bg-navy-900 border border-navy-800 p-8 text-center text-sm text-slate-400">${t('no_library_books')}</div>`
          }
        </div>
      `;
    }

    function renderWishlist() {
      const saved = getPublishedBooks().filter(b => state.wishlistIds.includes(b.id));
      return `
        <div class="space-y-4">
          <h2 class="text-lg font-extrabold">${t('nav_wishlist')}</h2>
          ${saved.length
            ? `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">${saved.map(renderBookCard).join('')}</div>`
            : `<div class="rounded-2xl bg-navy-900 border border-navy-800 p-8 text-center text-sm text-slate-400">${t('no_wishlist_books')}</div>`
          }
        </div>
      `;
    }

    function renderProfile() {
      const displayName = (state.session && state.session.name) || state.profile.name || 'Guest Demo';
      const displayEmail = (state.session && state.session.email) || state.profile.email || 'guest@local';
      return `
        <div class="max-w-xl space-y-4">
          <div class="rounded-2xl bg-navy-900 border border-navy-800 p-5 space-y-2">
            <div class="text-lg font-extrabold">${escapeXml(displayName)}</div>
            <div class="text-xs text-slate-400 font-mono">${escapeXml(displayEmail)}</div>
            <div class="text-xs text-ice-300 font-bold">${t('email_verified')} • ${t('orders')}: ${state.orders.length}</div>
          </div>
          <div class="rounded-2xl bg-navy-900 border border-navy-800 p-5 space-y-3">
            <div class="flex items-center justify-between">
              <div>
                <div class="font-extrabold text-sm">${t('lang_title')}</div>
                <div class="text-xs text-slate-400">${t('lang_desc')}</div>
              </div>
              <button type="button" onclick="state.langDrawerOpen=!state.langDrawerOpen;state.pendingLang=state.lang;render()" class="px-3 py-1.5 rounded-xl bg-navy-800 text-xs font-bold">
                ${state.langDrawerOpen ? t('lang_close') : t('lang_open')}
              </button>
            </div>
            ${state.langDrawerOpen ? `
              <div class="space-y-2.5 pt-2 border-t border-navy-800">
                <div class="grid grid-cols-2 gap-2">
                  <button type="button" onclick="state.pendingLang='en';render()" class="py-2 rounded-xl text-xs font-bold ${state.pendingLang === 'en' ? 'bg-ice-400 text-navy-950' : 'bg-navy-800 text-slate-200'}">English</button>
                  <button type="button" onclick="state.pendingLang='ms';render()" class="py-2 rounded-xl text-xs font-bold ${state.pendingLang === 'ms' ? 'bg-ice-400 text-navy-950' : 'bg-navy-800 text-slate-200'}">Bahasa Melayu</button>
                  <button type="button" onclick="state.pendingLang='zh';render()" class="py-2 rounded-xl text-xs font-bold ${state.pendingLang === 'zh' ? 'bg-ice-400 text-navy-950' : 'bg-navy-800 text-slate-200'}">中文</button>
                  <button type="button" onclick="state.pendingLang='ta';render()" class="py-2 rounded-xl text-xs font-bold ${state.pendingLang === 'ta' ? 'bg-ice-400 text-navy-950' : 'bg-navy-800 text-slate-200'}">தமிழ்</button>
                </div>
                <button type="button" onclick="state.lang=state.pendingLang;state.langDrawerOpen=false;persistState();toast(t('lang_updated'));render()" class="w-full py-2.5 rounded-xl bg-ice-400 text-navy-950 text-xs font-extrabold">${t('lang_save')}</button>
              </div>
            ` : ''}
          </div>
        </div>
      `;
    }

    function handleCoverFileSelect(input, kind) {
      const file = input && input.files && input.files[0];
      if (!file) return;
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        state.adminDraft.uploadStatus = 'error';
        state.adminDraft.uploadMessage = t('book_err_img');
        render();
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (kind === 'preview') state.adminDraft.previewImage = String(reader.result || '');
        else state.adminDraft.coverPreview = String(reader.result || '');
        state.adminDraft.uploadStatus = 'idle';
        state.adminDraft.uploadMessage = '';
        render();
      };
      reader.readAsDataURL(file);
    }

    function clearAdminImage(kind) {
      if (kind === 'preview') state.adminDraft.previewImage = '';
      else state.adminDraft.coverPreview = '';
      render();
    }

    function handlePdfFileSelect(input) {
      const file = input && input.files && input.files[0];
      if (!file) return;
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      if (!isPdf) {
        state.adminDraft.uploadStatus = 'error';
        state.adminDraft.uploadMessage = t('book_err_pdf_type');
        render();
        return;
      }
      if (file.size > 50 * 1024 * 1024) {
        state.adminDraft.uploadStatus = 'error';
        state.adminDraft.uploadMessage = t('book_err_pdf_size');
        render();
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        state.adminDraft.pdfMeta = { name: file.name, sizeBytes: file.size };
        state.adminDraft.pdfDataUrl = String(reader.result || '');
        state.adminDraft.uploadStatus = 'idle';
        state.adminDraft.uploadMessage = t('book_pdf_ready');
        render();
      };
      reader.readAsDataURL(file);
    }

    function removeAdminPdf() {
      state.adminDraft.pdfMeta = null;
      state.adminDraft.pdfDataUrl = '';
      state.adminDraft.uploadMessage = '';
      render();
    }

    function startEditBook(id) {
      const b = (state.books || []).find(x => x.id === id);
      if (!b) return;
      state.adminDraft = {
        editingId: b.id,
        title: b.title,
        author: b.author,
        category: b.category || 'Architecture',
        price: String(b.price ?? 0),
        description: b.description || '',
        status: isBookPublished(b) ? 'Published' : 'Draft',
        coverPreview: b.cover || '',
        previewImage: b.previewImage || '',
        pdfMeta: b.pdfMeta ? { ...b.pdfMeta } : null,
        pdfDataUrl: sessionPdfStore[b.id] || b.pdfDataUrl || b.pdfUrl || '',
        uploadStatus: 'idle',
        uploadMessage: ''
      };
      setAdminTab('add-book');
    }

    async function toggleBookPublishStatus(id) {
      let updatedBook = null;
      state.books = (state.books || []).map(b => {
        if (b.id !== id) return b;
        const nextPub = !isBookPublished(b);
        updatedBook = { ...b, published: nextPub, status: nextPub ? 'Published' : 'Draft' };
        return updatedBook;
      });
      persistState();
      render();
      if (updatedBook) await supaUpsertRow('books', serializeBookRow(updatedBook));
    }

    async function deleteBook(id) {
      state.books = (state.books || []).filter(b => b.id !== id);
      state.wishlistIds = (state.wishlistIds || []).filter(x => x !== id);
      delete sessionPdfStore[id];
      persistState();
      toast(t('toast_book_deleted'));
      render();
      await supaDeleteRow('books', id);
    }

    async function saveBookFromAdmin(e) {
      if (e && e.preventDefault) e.preventDefault();
      const d = state.adminDraft;
      const title = String(d.title || '').trim();
      const author = String(d.author || '').trim();
      const priceNum = Math.max(0, Number(d.price) || 0);
      if (!title || !author) return;
      const isPublished = d.status === 'Published';
      const cover = d.coverPreview || makeCoverSvg(title, author, '#b45309');

      const bookId = d.editingId || ('bk-' + Date.now());
      let pdfUrl = '';
      if (d.pdfDataUrl && /^https?:\/\//i.test(d.pdfDataUrl)) {
        pdfUrl = d.pdfDataUrl;
      } else if (d.pdfDataUrl && getActiveSupabase()) {
        const uploadedUrl = await supaUploadFile(
          state.supabaseConfig.pdfsBucket || 'book-pdfs',
          `${bookId}.pdf`,
          d.pdfDataUrl,
          'application/pdf'
        );
        if (uploadedUrl) pdfUrl = uploadedUrl;
      }

      if (d.pdfDataUrl) sessionPdfStore[bookId] = d.pdfDataUrl;
      else delete sessionPdfStore[bookId];

      const safePersistPdf = pdfUrl || (d.pdfDataUrl && d.pdfDataUrl.length < 2800000 ? d.pdfDataUrl : '');

      const bookRecord = {
        id: bookId,
        title,
        author,
        category: d.category,
        price: priceNum,
        discountPrice: null,
        rating: 5.0,
        published: isPublished,
        status: d.status,
        description: d.description.trim() || title,
        cover,
        previewImage: d.previewImage || '',
        pdfUrl: pdfUrl || safePersistPdf,
        pdfMeta: d.pdfMeta ? { ...d.pdfMeta } : null,
        pdfDataUrl: safePersistPdf
      };

      if (d.editingId) {
        state.books = state.books.map(b => b.id === d.editingId ? bookRecord : b);
        toast(`${t('book_updated')}: ${title}`);
      } else {
        state.books.unshift(bookRecord);
        toast(`${isPublished ? t('book_published') : t('book_draft')}: ${title}`);
      }

      state.adminDraft = {
        editingId: null, title: '', author: '', category: 'Architecture',
        price: '', description: '', status: 'Published',
        coverPreview: '', previewImage: '', pdfMeta: null, pdfDataUrl: '',
        uploadStatus: 'idle', uploadMessage: ''
      };
      persistState();
      const synced = await supaUpsertRow('books', serializeBookRow(bookRecord));
      if (synced) toast(t('book_cloud_ok'));
      setAdminTab('books');
    }

    function startEditVoucher(id) {
      const v = state.vouchers.find(x => x.id === id);
      if (!v) return;
      state.voucherDraft = {
        editingId: v.id, name: v.name, code: v.code, description: v.description || '',
        discountType: v.discountType || 'percentage', discountValue: String(v.discountValue ?? 0),
        applyToAll: Boolean(v.applyToAll), applicableBookIds: Array.isArray(v.applicableBookIds) ? [...v.applicableBookIds] : [],
        minPurchase: String(v.minPurchase ?? 0), maxDiscount: String(v.maxDiscount ?? 0),
        startDate: v.startDate || getTodayIso(), expiryDate: v.expiryDate || '2027-12-31',
        usageLimit: String(v.usageLimit ?? 100), status: v.status || 'active'
      };
      setAdminTab('vouchers');
    }

    function cancelEditVoucher() {
      state.voucherDraft = {
        editingId: null, name: '', code: '', description: '', discountType: 'percentage',
        discountValue: '20', applyToAll: true, applicableBookIds: [], minPurchase: '0',
        maxDiscount: '0', startDate: '2026-01-01', expiryDate: '2027-12-31', usageLimit: '100', status: 'active'
      };
      render();
    }

    function toggleVoucherBookSelection(bookId) {
      const list = state.voucherDraft.applicableBookIds;
      const idx = list.indexOf(bookId);
      if (idx >= 0) list.splice(idx, 1);
      else list.push(bookId);
      state.voucherDraft.applyToAll = false;
      render();
    }

    function setVoucherSelectAll(selectAll) {
      state.voucherDraft.applyToAll = selectAll;
      state.voucherDraft.applicableBookIds = selectAll ? state.books.map(b => b.id) : [];
      render();
    }

    async function saveVoucherFromAdmin(e) {
      if (e && e.preventDefault) e.preventDefault();
      const d = state.voucherDraft;
      const code = String(d.code || '').trim().toUpperCase();
      if (!d.name.trim() || !code) return;
      const duplicate = state.vouchers.find(v => v.code.toUpperCase() === code && v.id !== d.editingId);
      if (duplicate) { toast(t('vch_dup')); return; }

      const record = {
        id: d.editingId || ('vch-' + Date.now()),
        name: d.name.trim(), code, description: d.description.trim(),
        discountType: d.discountType === 'fixed' ? 'fixed' : 'percentage',
        discountValue: Math.max(0, Number(d.discountValue) || 0),
        applyToAll: Boolean(d.applyToAll),
        applicableBookIds: d.applyToAll ? [] : [...d.applicableBookIds],
        minPurchase: Math.max(0, Number(d.minPurchase) || 0),
        maxDiscount: Math.max(0, Number(d.maxDiscount) || 0),
        startDate: d.startDate || getTodayIso(),
        expiryDate: d.expiryDate || '2027-12-31',
        usageLimit: Math.max(1, parseInt(d.usageLimit, 10) || 1),
        usageCount: d.editingId ? (state.vouchers.find(v => v.id === d.editingId)?.usageCount || 0) : 0,
        status: d.status === 'inactive' ? 'inactive' : 'active'
      };

      if (d.editingId) {
        state.vouchers = state.vouchers.map(v => v.id === d.editingId ? record : v);
        toast(`${t('vch_updated')}: ${record.code}`);
      } else {
        state.vouchers.unshift(record);
        toast(`${t('vch_created')}: ${record.code}`);
      }
      persistState();
      await supaUpsertRow('vouchers', {
        id: record.id,
        name: record.name,
        code: record.code,
        description: record.description,
        discount_type: record.discountType,
        discount_value: record.discountValue,
        apply_to_all: record.applyToAll,
        applicable_book_ids: record.applicableBookIds,
        min_purchase: record.minPurchase,
        max_discount: record.maxDiscount,
        start_date: record.startDate,
        expiry_date: record.expiryDate,
        usage_limit: record.usageLimit,
        usage_count: record.usageCount,
        status: record.status
      });
      cancelEditVoucher();
    }

    async function toggleVoucherStatus(id) {
      const v = state.vouchers.find(x => x.id === id);
      if (!v) return;
      v.status = v.status === 'active' ? 'inactive' : 'active';
      persistState();
      render();
      await supaUpsertRow('vouchers', {
        id: v.id,
        name: v.name,
        code: v.code,
        description: v.description || '',
        discount_type: v.discountType,
        discount_value: v.discountValue,
        apply_to_all: v.applyToAll,
        applicable_book_ids: v.applicableBookIds || [],
        min_purchase: v.minPurchase || 0,
        max_discount: v.maxDiscount || 0,
        start_date: v.startDate || '2026-01-01',
        expiry_date: v.expiryDate || '2027-12-31',
        usage_limit: v.usageLimit || 100,
        usage_count: v.usageCount || 0,
        status: v.status
      });
    }

    async function deleteVoucher(id) {
      state.vouchers = state.vouchers.filter(v => v.id !== id);
      persistState();
      toast(t('vch_deleted'));
      render();
      await supaDeleteRow('vouchers', id);
    }

    function renderAdminVouchersTab() {
      const d = state.voucherDraft;
      const totalVouchers = state.vouchers.length;
      const activeVouchers = state.vouchers.filter(v => v.status === 'active' && !isVoucherExpired(v)).length;
      const expiredVouchers = state.vouchers.filter(v => isVoucherExpired(v)).length;
      const totalRedemptions = state.voucherRedemptions.length;

      return `
        <div class="space-y-5">
          <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div class="p-4 rounded-2xl bg-slate-900 border border-slate-800"><div class="text-xs text-slate-400">${t('vch_total')}</div><div class="text-xl font-extrabold mt-1">${totalVouchers}</div></div>
            <div class="p-4 rounded-2xl bg-slate-900 border border-slate-800"><div class="text-xs text-slate-400">${t('vch_active')}</div><div class="text-xl font-extrabold text-emerald-400 mt-1">${activeVouchers}</div></div>
            <div class="p-4 rounded-2xl bg-slate-900 border border-slate-800"><div class="text-xs text-slate-400">${t('vch_expired')}</div><div class="text-xl font-extrabold text-rose-400 mt-1">${expiredVouchers}</div></div>
            <div class="p-4 rounded-2xl bg-slate-900 border border-gold-400/30"><div class="text-xs text-gold-300">${t('vch_redemptions')}</div><div class="text-xl font-extrabold text-gold-400 mt-1">${totalRedemptions}</div></div>
          </div>

          <form onsubmit="safeCall('saveVoucherFromAdmin',event)" class="rounded-2xl bg-slate-900 border border-slate-800 p-4 sm:p-6 space-y-4">
            <div class="flex items-center justify-between gap-2">
              <h2 class="font-extrabold text-base text-gold-300">${d.editingId ? t('vch_edit') : t('vch_create')}</h2>
              ${d.editingId ? `<button type="button" onclick="safeCall('cancelEditVoucher')" class="text-xs text-slate-400 underline">${t('cancel_edit')}</button>` : ''}
            </div>
            <div class="grid sm:grid-cols-2 gap-3">
              <input required value="${escapeXml(d.name)}" oninput="state.voucherDraft.name=this.value" placeholder="${t('vch_name')}" class="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm" />
              <input required value="${escapeXml(d.code)}" oninput="state.voucherDraft.code=this.value.toUpperCase()" placeholder="${t('vch_code')}" class="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm font-mono uppercase" />
            </div>
            <input value="${escapeXml(d.description)}" oninput="state.voucherDraft.description=this.value" placeholder="${t('vch_desc')}" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm" />
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <select onchange="state.voucherDraft.discountType=this.value" class="px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm">
                <option value="percentage" ${d.discountType === 'percentage' ? 'selected' : ''}>${t('vch_pct')}</option>
                <option value="fixed" ${d.discountType === 'fixed' ? 'selected' : ''}>${t('vch_fixed')}</option>
              </select>
              <input type="number" step="0.01" min="0" required value="${escapeXml(d.discountValue)}" oninput="state.voucherDraft.discountValue=this.value" placeholder="${t('vch_value')}" class="px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm" />
              <input type="number" step="0.01" min="0" value="${escapeXml(d.minPurchase)}" oninput="state.voucherDraft.minPurchase=this.value" placeholder="${t('vch_min')}" class="px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm" />
              <input type="number" step="0.01" min="0" value="${escapeXml(d.maxDiscount)}" oninput="state.voucherDraft.maxDiscount=this.value" placeholder="${t('vch_max')}" class="px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm" />
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <input type="date" value="${escapeXml(d.startDate)}" oninput="state.voucherDraft.startDate=this.value" class="px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs" />
              <input type="date" value="${escapeXml(d.expiryDate)}" oninput="state.voucherDraft.expiryDate=this.value" class="px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs" />
              <input type="number" min="1" value="${escapeXml(d.usageLimit)}" oninput="state.voucherDraft.usageLimit=this.value" placeholder="${t('vch_limit')}" class="px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm" />
              <select onchange="state.voucherDraft.status=this.value" class="px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm">
                <option value="active" ${d.status === 'active' ? 'selected' : ''}>${t('status_active')}</option>
                <option value="inactive" ${d.status === 'inactive' ? 'selected' : ''}>${t('status_inactive')}</option>
              </select>
            </div>
            <div class="rounded-xl bg-slate-950 border border-slate-800 p-3.5 space-y-2.5">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-xs font-bold text-gold-300">${t('vch_applicable')}</span>
                <div class="flex gap-2">
                  <button type="button" onclick="safeCall('setVoucherSelectAll',true)" class="px-2.5 py-1 rounded-lg bg-slate-800 text-[11px] font-bold text-gold-300">${t('vch_select_all')}</button>
                  <button type="button" onclick="safeCall('setVoucherSelectAll',false)" class="px-2.5 py-1 rounded-lg bg-slate-800 text-[11px] font-bold text-slate-300">${t('vch_deselect_all')}</button>
                </div>
              </div>
              <div class="grid sm:grid-cols-2 gap-2">
                ${state.books.map(b => {
                  const checked = d.applyToAll || d.applicableBookIds.includes(b.id);
                  return `
                    <label class="flex items-center gap-2.5 p-2 rounded-lg bg-slate-900 border border-slate-800 text-xs cursor-pointer">
                      <input type="checkbox" ${checked ? 'checked' : ''} onchange="safeCall('toggleVoucherBookSelection','${escapeXml(b.id)}')" class="accent-amber-400" />
                      <span class="truncate flex-1 font-semibold">${escapeXml(b.title)}</span>
                    </label>
                  `;
                }).join('')}
              </div>
            </div>
            <button type="submit" class="w-full py-3 rounded-xl bg-gold-400 hover:bg-gold-300 text-navy-950 font-extrabold text-sm">
              ${d.editingId ? t('save_changes') : t('vch_create')}
            </button>
          </form>

          <div class="space-y-2.5">
            <h3 class="text-xs font-extrabold uppercase text-gold-300">${t('vch_list')}</h3>
            ${state.vouchers.map(v => {
              const expired = isVoucherExpired(v);
              const label = v.discountType === 'percentage' ? `${v.discountValue}%` : `RM ${Number(v.discountValue).toFixed(2)}`;
              const scope = v.applyToAll ? t('vch_all_books') : t('vch_selected_fmt').replace('{n}', String((v.applicableBookIds || []).length));
              const usedText = t('vch_used_fmt').replace('{u}', String(v.usageCount || 0)).replace('{l}', String(v.usageLimit));
              const expText = t('vch_exp_fmt').replace('{d}', String(v.expiryDate));
              const badgeText = expired ? t('status_expired') : (v.status === 'active' ? t('status_active') : t('status_inactive'));
              return `
                <div class="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div class="space-y-1 min-w-0">
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="font-mono text-xs font-extrabold text-gold-400">${escapeXml(v.code)}</span>
                      <span class="font-bold text-sm">${escapeXml(v.name)}</span>
                      <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${expired ? 'bg-rose-500/20 text-rose-300' : (v.status === 'active' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400')}">${badgeText}</span>
                    </div>
                    <div class="text-xs text-slate-400">${label} • ${scope} • ${usedText} • ${escapeXml(expText)}</div>
                  </div>
                  <div class="flex flex-wrap gap-1.5 shrink-0">
                    <button type="button" onclick="safeCall('startEditVoucher','${escapeXml(v.id)}')" class="px-3 py-1.5 rounded-xl bg-slate-800 text-gold-300 text-xs font-bold">${t('edit')}</button>
                    <button type="button" onclick="safeCall('toggleVoucherStatus','${escapeXml(v.id)}')" class="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold">${v.status === 'active' ? t('vch_deactivate') : t('vch_activate')}</button>
                    <button type="button" onclick="safeCall('deleteVoucher','${escapeXml(v.id)}')" class="px-3 py-1.5 rounded-xl bg-rose-500/20 text-rose-300 text-xs font-bold">${t('delete')}</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <div class="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-2">
            <h3 class="text-xs font-extrabold uppercase text-gold-300">${t('vch_history')}</h3>
            ${state.voucherRedemptions.length ? state.voucherRedemptions.map(r => `
              <div class="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs flex flex-wrap items-center justify-between gap-2">
                <div><span class="font-mono text-gold-400">${escapeXml(r.code)}</span> • ${escapeXml(r.bookTitle)} (${escapeXml(r.orderId)})</div>
                <div class="font-mono text-emerald-300">-RM ${Number(r.discountAmount).toFixed(2)} -> RM ${Number(r.finalPrice).toFixed(2)}</div>
              </div>
            `).join('') : `<div class="text-xs text-slate-500">${t('vch_no_history')}</div>`}
          </div>
        </div>
      `;
    }

    async function publishAdminNotice(e) {
      if (e && e.preventDefault) e.preventDefault();
      const title = state.noticeDraft.title.trim() || t('notifications');
      const message = state.noticeDraft.message.trim();
      if (!message) return;
      const item = {
        id: 'n-' + Date.now(),
        title,
        text: message,
        audience: state.noticeDraft.audience || 'All Customers',
        createdAt: getTodayIso(),
        read: false
      };
      state.notifications.unshift(item);
      state.noticeDraft = { title: '', message: '', audience: 'All Customers' };
      persistState();
      toast(t('notice_toast'));
      render();
      await supaUpsertRow('notifications', {
        id: item.id,
        title: item.title,
        text: item.text,
        audience: item.audience,
        created_at: item.createdAt,
        read: item.read
      });
    }

    async function deleteAdminNotice(id) {
      state.notifications = state.notifications.filter(n => n.id !== id);
      persistState();
      toast(t('notice_deleted'));
      render();
      await supaDeleteRow('notifications', id);
    }

    async function handleQrFileSelect(input) {
      const file = input && input.files && input.files[0];
      if (!file) return;
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        toast(t('book_err_img'));
        return;
      }
      const reader = new FileReader();
      reader.onload = async () => {
        state.paymentSettings.qrImage = String(reader.result || '');
        persistState();
        toast(t('pay_saved'));
        render();
        await supaUpsertRow('payment_settings', {
          id: 'default',
          bank_name: state.paymentSettings.bankName || '',
          account_number: state.paymentSettings.accountNumber || '',
          account_holder: state.paymentSettings.accountHolder || '',
          qr_image: state.paymentSettings.qrImage || '',
          payment_note: state.paymentSettings.paymentNote || ''
        });
      };
      reader.readAsDataURL(file);
    }

    async function savePaymentSettings(e) {
      if (e && e.preventDefault) e.preventDefault();
      state.paymentSettings.bankName = state.paymentSettings.bankName.trim();
      state.paymentSettings.accountNumber = state.paymentSettings.accountNumber.trim();
      state.paymentSettings.accountHolder = state.paymentSettings.accountHolder.trim();
      state.paymentSettings.paymentNote = state.paymentSettings.paymentNote.trim();
      persistState();
      toast(t('pay_saved'));
      render();
      await supaUpsertRow('payment_settings', {
        id: 'default',
        bank_name: state.paymentSettings.bankName,
        account_number: state.paymentSettings.accountNumber,
        account_holder: state.paymentSettings.accountHolder,
        qr_image: state.paymentSettings.qrImage || '',
        payment_note: state.paymentSettings.paymentNote
      });
    }

    async function approveOrder(id) {
      const o = state.orders.find(x => x.id === id);
      if (!o) return;
      o.status = 'PAID';
      o.verifiedAt = new Date().toISOString().slice(0, 16).replace('T', ' ');
      if (o.bookId && !state.libraryIds.includes(o.bookId)) state.libraryIds.push(o.bookId);
      persistState();
      toast(`${t('toast_approved')}: ${o.id}`);
      render();
      await supaUpsertRow('orders', serializeOrderRow(o));
    }

    async function rejectOrder(id) {
      const o = state.orders.find(x => x.id === id);
      if (!o) return;
      o.status = 'REJECTED';
      o.verifiedAt = new Date().toISOString().slice(0, 16).replace('T', ' ');
      persistState();
      toast(`${t('toast_rejected')}: ${o.id}`);
      render();
      await supaUpsertRow('orders', serializeOrderRow(o));
    }

    async function deleteOrder(id) {
      state.orders = (state.orders || []).filter(o => o.id !== id);
      persistState();
      toast(t('toast_order_deleted'));
      render();
      await supaDeleteRow('orders', id);
    }

    function renderAdminDashboardChart() {
      const orders = state.orders || [];
      const paidOrders = orders.filter(o => o.status === 'PAID');
      const pendingOrders = orders.filter(o => o.status === 'PENDING');
      const rejectedOrders = orders.filter(o => o.status === 'REJECTED');

      const paidRev = paidOrders.reduce((s, o) => s + Number(o.amount || 0), 0);
      const pendingRev = pendingOrders.reduce((s, o) => s + Number(o.amount || 0), 0);
      const discountTotal = paidOrders.reduce((s, o) => s + Number(o.discountAmount || 0), 0);
      const maxBar = Math.max(1, paidRev, pendingRev);

      const paidPct = Math.round((paidRev / maxBar) * 100);
      const pendPct = Math.round((pendingRev / maxBar) * 100);

      const portfolioMap = {};
      paidOrders.forEach(o => {
        const key = o.bookTitle || o.bookId || 'Buku';
        if (!portfolioMap[key]) portfolioMap[key] = { title: key, units: 0, amount: 0 };
        portfolioMap[key].units += 1;
        portfolioMap[key].amount += Number(o.amount || 0);
      });
      const portfolioList = Object.values(portfolioMap).sort((a, b) => b.amount - a.amount);
      const maxPortAmt = Math.max(1, ...portfolioList.map(p => p.amount));

      return `
        <div class="space-y-4 mt-4">
          <div class="rounded-2xl bg-slate-900 border border-gold-400/30 p-4 sm:p-5 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 class="font-extrabold text-sm sm:text-base text-gold-300">Carta Penghasilan & Jualan</h3>
                <p class="text-[11px] text-slate-400">Ringkasan jumlah wang masuk daripada pesanan yang disahkan dan menunggu.</p>
              </div>
              <span class="px-2.5 py-1 rounded-full bg-gold-400/15 border border-gold-400/30 text-[11px] font-mono font-bold text-gold-300">
                RM ${paidRev.toFixed(2)}
              </span>
            </div>

            <div class="grid grid-cols-3 gap-2 text-center">
              <div class="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <div class="text-[10px] uppercase text-emerald-400 font-bold">Disahkan (PAID)</div>
                <div class="text-sm sm:text-base font-extrabold text-emerald-300 mt-0.5">RM ${paidRev.toFixed(0)}</div>
                <div class="text-[10px] text-slate-500">${paidOrders.length} pesanan</div>
              </div>
              <div class="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <div class="text-[10px] uppercase text-gold-300 font-bold">Menunggu</div>
                <div class="text-sm sm:text-base font-extrabold text-gold-400 mt-0.5">RM ${pendingRev.toFixed(0)}</div>
                <div class="text-[10px] text-slate-500">${pendingOrders.length} pesanan</div>
              </div>
              <div class="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <div class="text-[10px] uppercase text-slate-400 font-bold">Diskaun Baucar</div>
                <div class="text-sm sm:text-base font-extrabold text-slate-200 mt-0.5">RM ${discountTotal.toFixed(0)}</div>
                <div class="text-[10px] text-slate-500">${rejectedOrders.length} ditolak</div>
              </div>
            </div>

            <div class="space-y-2.5 pt-1">
              <div class="space-y-1">
                <div class="flex justify-between text-[11px] font-bold">
                  <span class="text-emerald-300">Penghasilan Disahkan</span>
                  <span class="font-mono text-emerald-300">RM ${paidRev.toFixed(2)}</span>
                </div>
                <div class="w-full h-3 rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
                  <div class="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-300 transition-all duration-500" style="width:${paidRev > 0 ? Math.max(8, paidPct) : 0}%"></div>
                </div>
              </div>

              <div class="space-y-1">
                <div class="flex justify-between text-[11px] font-bold">
                  <span class="text-gold-300">Menunggu Pengesahan</span>
                  <span class="font-mono text-gold-300">RM ${pendingRev.toFixed(2)}</span>
                </div>
                <div class="w-full h-3 rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
                  <div class="h-full rounded-full bg-gradient-to-r from-gold-500 to-gold-300 transition-all duration-500" style="width:${pendingRev > 0 ? Math.max(8, pendPct) : 0}%"></div>
                </div>
              </div>
            </div>
          </div>

          <div class="rounded-2xl bg-slate-900 border border-slate-800 p-4 sm:p-5 space-y-3">
            <div class="flex items-center justify-between gap-2">
              <h3 class="font-extrabold text-sm text-gold-300">Portfolio Jualan Mengikut Buku</h3>
              <span class="text-[11px] font-mono text-slate-400">${portfolioList.length} buku terjual</span>
            </div>
            ${portfolioList.length ? `
              <div class="space-y-2.5">
                ${portfolioList.map(item => {
                  const pct = Math.max(10, Math.round((item.amount / maxPortAmt) * 100));
                  return `
                    <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                      <div class="flex items-center justify-between gap-2 text-xs">
                        <span class="font-bold text-slate-200 truncate">${escapeXml(item.title)}</span>
                        <span class="font-mono font-extrabold text-gold-300 shrink-0">RM ${item.amount.toFixed(2)}</span>
                      </div>
                      <div class="flex items-center gap-2">
                        <div class="flex-1 h-2 rounded-full bg-slate-900 overflow-hidden">
                          <div class="h-full rounded-full bg-gold-400" style="width:${pct}%"></div>
                        </div>
                        <span class="text-[10px] font-mono text-slate-400 shrink-0">${item.units} unit</span>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            ` : `
              <div class="p-4 rounded-xl bg-slate-950 border border-dashed border-slate-800 text-center text-xs text-slate-400">
                Belum ada jualan yang disahkan (PAID). Apabila anda meluluskan bayaran di tab <span class="font-bold text-gold-300">Verify</span>, graf dan portfolio penghasilan akan dikemas kini secara automatik di sini.
              </div>
            `}
          </div>
        </div>
      `;
    }

    function renderAdmin() {
      if (!isAdminSession()) {
        return `<div class="rounded-2xl bg-slate-900 border border-rose-500/40 p-6 text-center space-y-3 max-w-lg mx-auto">
          <div class="font-extrabold text-rose-300">${t('admin_restricted')}</div>
          <p class="text-xs text-slate-400">${t('admin_restricted_desc')}</p>
          <button type="button" onclick="safeCall('returnToEntryAuth','login')" class="px-4 py-2 rounded-xl bg-gold-400 text-navy-950 font-extrabold text-xs">${t('auth_signin_tab')}</button>
        </div>`;
      }
      const tabs = [
        ['dashboard', t('tab_dashboard')],
        ['books', t('tab_books')],
        ['add-book', t('tab_add_book')],
        ['vouchers', t('tab_vouchers')],
        ['notices', t('tab_notices')],
        ['payment-settings', t('tab_payment_settings')],
        ['payments', t('tab_payments')]
      ];
      const pending = state.orders.filter(o => o.status === 'PENDING').length;
      const revenue = state.orders.filter(o => o.status === 'PAID').reduce((s, o) => s + Number(o.amount || 0), 0);

      let body = '';
      if (state.adminTab === 'dashboard') {
        body = `
          <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div class="p-4 rounded-2xl bg-slate-900 border border-slate-800"><div class="text-xs text-slate-400">${t('total_revenue')}</div><div class="text-xl font-extrabold mt-1">RM ${revenue.toFixed(0)}</div></div>
            <div class="p-4 rounded-2xl bg-slate-900 border border-slate-800"><div class="text-xs text-slate-400">${t('total_books')}</div><div class="text-xl font-extrabold mt-1">${state.books.length}</div></div>
            <div class="p-4 rounded-2xl bg-slate-900 border border-slate-800"><div class="text-xs text-slate-400">${t('total_customers')}</div><div class="text-xl font-extrabold mt-1">${state.orders.length}</div></div>
            <div class="p-4 rounded-2xl bg-slate-900 border border-gold-400/30"><div class="text-xs text-gold-300">${t('pending_payments')}</div><div class="text-xl font-extrabold text-gold-400 mt-1">${pending}</div></div>
          </div>
          ${renderAdminDashboardChart()}
        `;
      } else if (state.adminTab === 'books') {
        body = `
          <div class="space-y-3">
            ${state.books.length ? state.books.map(b => {
              const isPub = isBookPublished(b);
              return `
                <div class="rounded-2xl bg-slate-900 border border-slate-800 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div class="flex items-center gap-3 min-w-0">
                    <img src="${b.cover || makeCoverSvg(b.title, b.author, '#b45309')}" alt="${escapeXml(b.title)}" class="w-12 h-16 rounded-lg object-cover border border-slate-700 shrink-0" />
                    <div class="min-w-0">
                      <div class="flex items-center gap-2">
                        <span class="font-extrabold text-sm truncate">${escapeXml(b.title)}</span>
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${isPub ? 'bg-emerald-500/20 text-emerald-300' : 'bg-gold-400/20 text-gold-300'}">${isPub ? t('status_published') : t('status_draft')}</span>
                      </div>
                      <div class="text-xs text-slate-400 truncate">${escapeXml(b.author)} • ${escapeXml(categoryLabel(b.category))} • RM ${Number(b.discountPrice ?? b.price ?? 0).toFixed(0)}</div>
                      <div class="text-[11px] text-slate-500 truncate">${b.pdfMeta ? `${escapeXml(b.pdfMeta.name)} (${formatFileSize(b.pdfMeta.sizeBytes)})` : t('book_no_pdf')}</div>
                    </div>
                  </div>
                  <div class="flex flex-wrap gap-1.5 shrink-0">
                    <button type="button" onclick="safeCall('startEditBook','${escapeXml(b.id)}')" class="px-3 py-1.5 rounded-xl bg-gold-400/15 text-gold-300 border border-gold-400/30 text-xs font-bold">${t('edit')}</button>
                    <button type="button" onclick="safeCall('toggleBookPublishStatus','${escapeXml(b.id)}')" class="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold">${isPub ? t('hide_draft') : t('publish')}</button>
                    <button type="button" onclick="safeCall('deleteBook','${escapeXml(b.id)}')" class="px-3 py-1.5 rounded-xl bg-rose-500/20 text-rose-300 text-xs font-bold">${t('delete')}</button>
                  </div>
                </div>
              `;
            }).join('') : `<div class="rounded-2xl bg-slate-900 border border-slate-800 p-8 text-center text-sm text-slate-400">${t('no_published_books')}</div>`}
          </div>
        `;
      } else if (state.adminTab === 'add-book') {
        const d = state.adminDraft;
        const isUploading = d.uploadStatus === 'uploading';
        body = `
          <form onsubmit="safeCall('saveBookFromAdmin',event)" class="rounded-2xl bg-slate-900 border border-slate-800 p-4 sm:p-6 space-y-4 max-w-2xl">
            <div class="flex items-center justify-between gap-2">
              <h2 class="font-extrabold text-base text-gold-300">${d.editingId ? t('edit') : t('add_book')}</h2>
              ${d.editingId ? `<button type="button" onclick="state.adminDraft.editingId=null;render()" class="text-xs text-slate-400 underline">${t('cancel_edit')}</button>` : ''}
            </div>
            <div class="grid sm:grid-cols-2 gap-3">
              <input required value="${escapeXml(d.title)}" oninput="state.adminDraft.title=this.value" placeholder="${t('book_title_ph')}" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm" />
              <input required value="${escapeXml(d.author)}" oninput="state.adminDraft.author=this.value" placeholder="${t('book_author_ph')}" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm" />
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <select onchange="state.adminDraft.category=this.value" class="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm">
                ${['Architecture', 'Security', 'Design', 'Business', 'AI & Data'].map(c => `<option value="${c}" ${d.category === c ? 'selected' : ''}>${categoryLabel(c)}</option>`).join('')}
              </select>
              <input type="number" min="0" step="0.01" required value="${escapeXml(d.price)}" oninput="state.adminDraft.price=this.value" placeholder="${t('book_price_ph')}" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm" />
              <select onchange="state.adminDraft.status=this.value" class="col-span-2 sm:col-span-1 w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm">
                <option value="Published" ${d.status === 'Published' ? 'selected' : ''}>${t('status_published')}</option>
                <option value="Draft" ${d.status === 'Draft' ? 'selected' : ''}>${t('status_draft')}</option>
              </select>
            </div>
            <textarea rows="3" oninput="state.adminDraft.description=this.value" placeholder="${t('book_desc_ph')}" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm">${escapeXml(d.description)}</textarea>
            <div class="grid sm:grid-cols-2 gap-3">
              <div class="rounded-xl bg-slate-950 border border-dashed border-gold-400/40 p-3.5 space-y-2.5">
                <div class="flex items-center justify-between">
                  <span class="text-xs font-bold text-gold-300">${t('book_cover_lbl')}</span>
                  ${d.coverPreview ? `<button type="button" onclick="safeCall('clearAdminImage','cover')" class="text-[11px] text-rose-300">${t('delete')}</button>` : ''}
                </div>
                <img src="${d.coverPreview || makeCoverSvg(d.title || 'Book Cover', d.author || 'Glacian', '#b45309')}" class="w-full h-36 object-cover rounded-lg border border-slate-800" />
                <label class="block w-full text-center py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold cursor-pointer">
                  ${d.coverPreview ? t('book_replace_cover') : t('book_upload_cover')}
                  <input type="file" accept="image/jpeg,image/png,image/webp" onchange="safeCall('handleCoverFileSelect',this,'cover')" class="hidden" />
                </label>
              </div>
              <div class="rounded-xl bg-slate-950 border border-dashed border-slate-700 p-3.5 space-y-2.5">
                <div class="flex items-center justify-between">
                  <span class="text-xs font-bold text-slate-300">${t('book_preview_lbl')}</span>
                  ${d.previewImage ? `<button type="button" onclick="safeCall('clearAdminImage','preview')" class="text-[11px] text-rose-300">${t('delete')}</button>` : ''}
                </div>
                ${d.previewImage
                  ? `<img src="${d.previewImage}" class="w-full h-36 object-cover rounded-lg border border-slate-800" />`
                  : `<div class="h-36 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-[11px] text-slate-500">${t('book_no_preview')}</div>`
                }
                <label class="block w-full text-center py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold cursor-pointer">
                  ${d.previewImage ? t('book_replace_preview') : t('book_upload_preview')}
                  <input type="file" accept="image/jpeg,image/png,image/webp" onchange="safeCall('handleCoverFileSelect',this,'preview')" class="hidden" />
                </label>
              </div>
            </div>
            <div class="rounded-xl bg-slate-950 border border-dashed border-gold-400/40 p-3.5 space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-bold text-gold-300">${t('book_pdf_lbl')}</span>
                <span class="text-[10px] font-mono text-slate-400">${t('book_private_bucket')}</span>
              </div>
              ${d.pdfMeta ? `
                <div class="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-xs">
                  <div class="min-w-0">
                    <div class="font-bold text-slate-200 truncate">${escapeXml(d.pdfMeta.name)}</div>
                    <div class="text-[11px] text-slate-400">${formatFileSize(d.pdfMeta.sizeBytes)}</div>
                  </div>
                  <div class="flex gap-1.5 shrink-0">
                    <label class="px-2.5 py-1 rounded-lg bg-slate-800 text-gold-300 font-bold cursor-pointer">
                      ${t('book_replace_pdf')}
                      <input type="file" accept="application/pdf,.pdf" onchange="safeCall('handlePdfFileSelect',this)" class="hidden" />
                    </label>
                    <button type="button" onclick="safeCall('removeAdminPdf')" class="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300 font-bold">${t('book_remove_pdf')}</button>
                  </div>
                </div>
              ` : `
                <label class="block w-full text-center py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold cursor-pointer">
                  ${t('book_upload_pdf')}
                  <input type="file" accept="application/pdf,.pdf" onchange="safeCall('handlePdfFileSelect',this)" class="hidden" />
                </label>
              `}
            </div>
            ${d.uploadMessage ? `<div class="rounded-xl px-3.5 py-2.5 text-xs border ${d.uploadStatus === 'error' ? 'bg-rose-500/15 border-rose-500/40 text-rose-200' : 'bg-slate-950 border-gold-400/30 text-gold-200'}">${escapeXml(d.uploadMessage)}</div>` : ''}
            <button type="submit" ${isUploading ? 'disabled' : ''} class="w-full py-3 rounded-xl bg-gold-400 hover:bg-gold-300 disabled:opacity-50 text-navy-950 font-extrabold text-sm">
              ${isUploading ? t('book_uploading') : (d.editingId ? t('save_changes') : t('publish_book'))}
            </button>
          </form>
        `;
      } else if (state.adminTab === 'vouchers') {
        body = renderAdminVouchersTab();
      } else if (state.adminTab === 'notices') {
        body = `
          <div class="space-y-4 max-w-2xl">
            <form onsubmit="safeCall('publishAdminNotice',event)" class="rounded-2xl bg-slate-900 border border-slate-800 p-4 sm:p-6 space-y-3">
              <h2 class="font-extrabold text-base text-gold-300">${t('notice_title_heading')}</h2>
              <input required value="${escapeXml(state.noticeDraft.title)}" oninput="state.noticeDraft.title=this.value" placeholder="${t('notice_title_ph')}" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm" />
              <textarea required rows="3" oninput="state.noticeDraft.message=this.value" placeholder="${t('notice_msg_ph')}" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm">${escapeXml(state.noticeDraft.message)}</textarea>
              <button type="submit" class="w-full py-2.5 rounded-xl bg-gold-400 hover:bg-gold-300 text-navy-950 font-extrabold text-sm">${t('notice_publish')}</button>
            </form>
            <div class="space-y-2">
              <h3 class="text-xs font-extrabold uppercase text-gold-300">${t('notice_sent')}</h3>
              ${state.notifications.map(n => `
                <div class="rounded-xl bg-slate-900 border border-slate-800 p-3.5 flex items-start justify-between gap-3 text-xs">
                  <div class="min-w-0">
                    <div class="font-extrabold text-gold-300">${escapeXml(n.title || t('notifications'))} <span class="text-[10px] font-mono text-slate-500">${escapeXml(n.createdAt || '')}</span></div>
                    <div class="text-slate-300 mt-0.5">${escapeXml(n.text)}</div>
                  </div>
                  <button type="button" onclick="safeCall('deleteAdminNotice','${escapeXml(n.id)}')" class="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300 font-bold shrink-0">${t('delete')}</button>
                </div>
              `).join('')}
            </div>
          </div>
        `;
      } else if (state.adminTab === 'payment-settings') {
        const ps = state.paymentSettings;
        body = `
          <form onsubmit="safeCall('savePaymentSettings',event)" class="rounded-2xl bg-slate-900 border border-slate-800 p-4 sm:p-6 space-y-4 max-w-2xl">
            <h2 class="font-extrabold text-base text-gold-300">${t('pay_heading')}</h2>
            <div class="grid sm:grid-cols-2 gap-3">
              <input required value="${escapeXml(ps.bankName)}" oninput="state.paymentSettings.bankName=this.value" placeholder="${t('pay_bank_ph')}" class="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm" />
              <input required value="${escapeXml(ps.accountNumber)}" oninput="state.paymentSettings.accountNumber=this.value" placeholder="${t('pay_acc_ph')}" class="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm font-mono" />
            </div>
            <input required value="${escapeXml(ps.accountHolder)}" oninput="state.paymentSettings.accountHolder=this.value" placeholder="${t('pay_holder_ph')}" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm" />
            <input value="${escapeXml(ps.paymentNote)}" oninput="state.paymentSettings.paymentNote=this.value" placeholder="${t('pay_note_ph')}" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm" />
            <div class="rounded-xl bg-slate-950 border border-dashed border-gold-400/40 p-4 space-y-3">
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-gold-300">${t('pay_qr_heading')}</span>
                ${ps.qrImage ? `<button type="button" onclick="state.paymentSettings.qrImage='';persistState();render()" class="text-xs text-rose-300 font-bold">${t('pay_remove_qr')}</button>` : ''}
              </div>
              <div class="flex items-center gap-4">
                ${ps.qrImage
                  ? `<img src="${ps.qrImage}" alt="QR" class="w-28 h-28 rounded-xl bg-white p-1.5 border border-slate-700 object-contain shrink-0" />`
                  : `<div class="w-28 h-28 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-[11px] text-slate-500 shrink-0">${t('no_qr')}</div>`
                }
                <label class="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold cursor-pointer">
                  ${ps.qrImage ? t('pay_replace_qr') : t('pay_upload_qr')}
                  <input type="file" accept="image/jpeg,image/png,image/webp" onchange="safeCall('handleQrFileSelect',this)" class="hidden" />
                </label>
              </div>
            </div>
            <button type="submit" class="w-full py-3 rounded-xl bg-gold-400 hover:bg-gold-300 text-navy-950 font-extrabold text-sm">${t('pay_save')}</button>
          </form>
        `;
      } else {
        body = `
          <div class="space-y-3">
            ${state.orders.length ? state.orders.map(o => `
              <div class="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
                <div class="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div class="font-mono text-xs text-gold-400">${escapeXml(o.id)} • ${escapeXml(o.code)}</div>
                    <div class="font-extrabold text-sm">${escapeXml(o.bookTitle)} — RM ${Number(o.amount || 0).toFixed(2)}</div>
                    <div class="text-xs text-slate-400">${escapeXml(o.customer)}${o.phone ? ` (${escapeXml(o.phone)})` : ''} • ${escapeXml(o.method)}${o.voucherCode ? ` • ${escapeXml(o.voucherCode)}` : ''}${o.receiptName ? ` • ${escapeXml(o.receiptName)}` : ''}</div>
                    ${o.verifiedAt ? `<div class="text-[11px] font-mono text-slate-500 mt-0.5">${escapeXml(o.status)} • ${escapeXml(o.verifiedAt)}</div>` : ''}
                  </div>
                  <div class="flex items-center gap-1.5">
                    <span class="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-800 border border-gold-400/30 text-gold-300">${escapeXml(o.status)}</span>
                    <button type="button" onclick="safeCall('deleteOrder','${escapeXml(o.id)}')" class="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300 text-[11px] font-bold">${t('delete')}</button>
                  </div>
                </div>
                ${o.status === 'PENDING' ? `
                  <div class="flex gap-2">
                    <button type="button" onclick="safeCall('approveOrder','${escapeXml(o.id)}')" class="flex-1 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs">${t('approve_payment')}</button>
                    <button type="button" onclick="safeCall('rejectOrder','${escapeXml(o.id)}')" class="flex-1 py-2.5 rounded-xl bg-rose-500 text-white font-extrabold text-xs">${t('reject_payment')}</button>
                  </div>
                ` : ''}
              </div>
            `).join('') : `<div class="rounded-2xl bg-slate-900 border border-slate-800 p-8 text-center text-sm text-slate-400">${t('orders')}: 0</div>`}
          </div>
        `;
      }

      return `
        <div class="space-y-4">
          <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5">
            ${tabs.map(([id, label]) => `
              <button type="button" onclick="safeCall('setAdminTab','${id}')" class="px-2 py-2 rounded-xl text-[11px] sm:text-xs font-bold truncate ${state.adminTab === id ? 'bg-gold-400 text-navy-950' : 'bg-slate-900 text-slate-300 border border-gold-400/20'}">${label}</button>
            `).join('')}
          </div>
          ${body}
        </div>
      `;
    }

    function renderFullscreenReader() {
      const book = (state.books || []).find(b => b.id === state.reader.bookId) || (state.books || [])[0];
      if (!book) return '';
      const activePdfSrc = sessionPdfStore[book.id] || book.pdfDataUrl || book.pdfUrl || '';

      return `
        <div class="fixed inset-0 z-50 bg-slate-950 flex flex-col">
          <div class="safe-top-bar min-h-[3.75rem] px-3 sm:px-6 border-b border-slate-800 flex items-center justify-between gap-2">
            <button type="button" onclick="safeCall('closeReader')" class="px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm font-bold">${t('close')}</button>
            <div class="text-sm sm:text-base font-extrabold truncate">${escapeXml(book.title)}</div>
            <div id="reader-page-badge" class="px-3 py-1.5 rounded-full bg-slate-900 border border-ice-400/30 text-xs font-mono text-ice-300 shrink-0">${state.reader.page} / ${state.reader.totalPages}</div>
          </div>

          <div id="reader-pdf-wrap" class="reader-stage flex-1 overflow-auto p-2 sm:p-4 flex justify-center items-start bg-slate-950">
            ${activePdfSrc
              ? `<div class="relative flex flex-col items-center w-full">
                  <div id="reader-pdf-loading" class="text-xs font-bold text-ice-300 py-2">Loading page...</div>
                  <canvas id="reader-pdf-canvas" class="rounded-xl shadow-2xl border border-slate-800 bg-white max-w-none"></canvas>
                </div>`
              : `<div class="w-full max-w-3xl rounded-2xl bg-navy-900 border border-slate-800 p-6 sm:p-8 space-y-4 self-start" style="font-size:${state.reader.zoom}%">
                  <div class="text-xs font-mono text-ice-400 uppercase">${state.reader.page} / ${state.reader.totalPages}</div>
                  <h2 class="text-xl sm:text-2xl font-extrabold">${escapeXml(book.title)}</h2>
                  <p class="text-slate-300 leading-relaxed">${escapeXml(book.description || '')}</p>
                  <p class="text-slate-400 leading-relaxed">${t('reader_note')}</p>
                </div>`
            }
          </div>

          <div class="py-3 px-3 sm:px-6 pb-[calc(0.85rem+var(--safe-bottom))] border-t border-slate-800 bg-slate-950/95 flex items-center justify-center gap-2.5 sm:gap-3">
            <button type="button" onclick="safeCall('stepReader',-1)" class="flex-1 max-w-[140px] min-h-[48px] px-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-sm sm:text-base font-extrabold">${t('reader_prev')}</button>
            <button type="button" onclick="state.reader.zoom=Math.max(80,state.reader.zoom-15);renderPdfPageToCanvas()" class="min-w-[54px] min-h-[48px] px-3 py-3 rounded-xl bg-slate-900 border border-slate-700 text-sm sm:text-base font-extrabold">A-</button>
            <button type="button" onclick="state.reader.zoom=Math.min(220,state.reader.zoom+15);renderPdfPageToCanvas()" class="min-w-[54px] min-h-[48px] px-3 py-3 rounded-xl bg-slate-900 border border-slate-700 text-sm sm:text-base font-extrabold">A+</button>
            <button type="button" onclick="safeCall('stepReader',1)" class="flex-1 max-w-[140px] min-h-[48px] px-4 py-3 rounded-xl bg-ice-400 text-navy-950 text-sm sm:text-base font-extrabold">${t('reader_next')}</button>
          </div>
        </div>
      `;
    }

    function updateOrientationBadge() {
      const badge = document.getElementById('orientation-badge');
      if (!badge) return;
      const isLand = window.matchMedia && window.matchMedia('(orientation: landscape)').matches;
      badge.textContent = isLand ? t('orientation_landscape') : t('orientation_portrait');
    }

    function render() {
      try {
        document.documentElement.lang = t('html_lang');
        const authed = hasStoreAccess();
        const isAdmin = isAdminSession() && state.route === 'admin';
        if (state.route === 'admin' && !isAdminSession()) {
          state.route = 'home';
        }

        const isDark = state.theme === 'dark';
        document.documentElement.classList.toggle('dark', isDark);
        document.documentElement.classList.toggle('light', !isDark);

        document.body.classList.remove('mode-admin', 'mode-customer', 'bg-navy-950', 'text-slate-100', 'bg-slate-50', 'text-slate-900');
        document.body.classList.add(
          isAdmin ? 'mode-admin' : 'mode-customer',
          'min-h-screen',
          'flex',
          'flex-col',
          ...(isDark ? ['bg-navy-950', 'text-slate-100'] : ['bg-slate-50', 'text-slate-900'])
        );

        const brandMark = document.getElementById('brand-mark');
        if (brandMark) {
          brandMark.className = `hidden sm:flex w-9 h-9 rounded-xl bg-gradient-to-br ${isAdmin ? 'from-navy-700 to-gold-400' : 'from-navy-700 to-ice-400'} items-center justify-center shrink-0`;
        }
        const brandWord = document.getElementById('brand-word');
        if (brandWord) brandWord.className = isAdmin ? 'text-gold-400' : 'text-ice-400';

        const modePill = document.getElementById('mode-pill');
        if (modePill) {
          modePill.textContent = isAdminSession() ? t('mode_admin') : t('mode_customer');
          modePill.className = isAdminSession()
            ? 'hidden sm:inline-flex text-[10px] px-2 py-0.5 rounded-full font-bold uppercase bg-gold-400/20 text-gold-300 border border-gold-400/40 shrink-0'
            : 'hidden sm:inline-flex text-[10px] px-2 py-0.5 rounded-full font-bold uppercase bg-ice-400/15 text-ice-300 border border-ice-400/30 shrink-0';
        }

        const notifIcon = document.getElementById('notif-icon');
        const themeIcon = document.getElementById('theme-icon');
        const notifDot = document.getElementById('notif-dot');
        if (notifIcon) notifIcon.className = `w-4 h-4 ${isAdmin ? 'text-gold-400' : 'text-ice-300'}`;
        if (themeIcon) themeIcon.className = `w-4 h-4 ${isAdmin ? 'text-gold-400' : 'text-ice-300'}`;
        if (notifDot) {
          notifDot.className = `hidden absolute top-1 right-1 w-2 h-2 rounded-full ${isAdmin ? 'bg-gold-400' : 'bg-ice-400'}`;
          notifDot.classList.toggle('hidden', !(state.notifications || []).some(n => !n.read));
        }

        const authBtn = document.getElementById('btn-auth-entry');
        const signOutBtn = document.getElementById('btn-sign-out');
        if (authBtn) authBtn.classList.toggle('hidden', Boolean(state.session));
        if (signOutBtn) signOutBtn.classList.toggle('hidden', !authed);

        const deskNav = document.getElementById('desktop-customer-nav');
        const mobCustNav = document.getElementById('mobile-customer-nav');
        const mobAdminNav = document.getElementById('mobile-admin-nav');

        if (deskNav) {
          deskNav.classList.toggle('hidden', !authed || isAdmin);
          deskNav.classList.toggle('md:flex', authed && !isAdmin);
        }
        if (mobCustNav) mobCustNav.classList.toggle('hidden', !authed || isAdmin);
        if (mobAdminNav) mobAdminNav.classList.toggle('hidden', !authed || !isAdmin);

        document.querySelectorAll('[data-i18n]').forEach(el => {
          const key = el.getAttribute('data-i18n');
          if (key) el.textContent = t(key);
        });
        document.querySelectorAll('[data-i18n-title]').forEach(el => {
          const key = el.getAttribute('data-i18n-title');
          const label = t(key);
          el.setAttribute('title', label);
          el.setAttribute('aria-label', label);
        });

        document.querySelectorAll('.nav-link').forEach(btn => {
          const k = btn.getAttribute('data-nav');
          btn.textContent = t('nav_' + k);
          btn.className = `nav-link px-3.5 py-1.5 rounded-xl transition whitespace-nowrap ${state.route === k ? 'bg-ice-400 text-navy-950 font-bold' : 'hover:bg-navy-800'}`;
        });

        document.querySelectorAll('.mob-nav').forEach(btn => {
          const k = btn.getAttribute('data-nav');
          const active = state.route === k;
          btn.classList.toggle('bg-ice-600', active);
          btn.classList.toggle('border', active);
          btn.classList.toggle('border-ice-300/60', active);
          btn.classList.toggle('text-white', active);
          btn.classList.toggle('bg-navy-950/60', !active);
          btn.classList.toggle('text-slate-200', !active);
        });

        const main = document.getElementById('app-main');
        if (!main) return;

        if (!authed) {
          main.innerHTML = renderEntryAuthGate();
        } else if (isAdmin) {
          main.innerHTML = renderAdmin();
        } else if (state.route === 'explore') {
          main.innerHTML = renderExplore();
        } else if (state.route === 'library') {
          main.innerHTML = renderLibrary();
        } else if (state.route === 'wishlist') {
          main.innerHTML = renderWishlist();
        } else if (state.route === 'profile') {
          main.innerHTML = renderProfile();
        } else {
          main.innerHTML = renderHome();
        }

        if (state.reader.open && authed) {
          const readerHtml = renderFullscreenReader();
          if (readerHtml) {
            openModal(readerHtml);
            setTimeout(() => { renderPdfPageToCanvas(); }, 20);
          }
        }

        updateOrientationBadge();
      } catch (err) {
        const main = document.getElementById('app-main');
        const errMsg = err && err.message ? err.message : 'Render error';
        if (main) {
          main.innerHTML = `
            <div class="max-w-lg mx-auto rounded-2xl bg-navy-900 border border-rose-500/40 p-5 space-y-3 text-xs">
              <div class="font-extrabold text-rose-300">App Render Notice</div>
              <div class="text-slate-300 font-mono break-all">${escapeXml(errMsg)}</div>
              <button type="button" onclick="location.reload()" class="px-4 py-2 rounded-xl bg-ice-400 text-navy-950 font-extrabold">Reload</button>
            </div>
          `;
        }
      }
    }

    window.addEventListener('error', (ev) => {
      const main = document.getElementById('app-main');
      if (main && !main.innerHTML.trim()) {
        main.innerHTML = `
          <div class="max-w-lg mx-auto rounded-2xl bg-navy-900 border border-rose-500/40 p-5 space-y-3 text-xs">
            <div class="font-extrabold text-rose-300">Script Error</div>
            <div class="text-slate-300 font-mono break-all">${escapeXml(ev && ev.message ? ev.message : 'Unknown error')}</div>
          </div>
        `;
      }
    });

    window.addEventListener('resize', updateOrientationBadge);
    window.addEventListener('orientationchange', updateOrientationBadge);
    render();
    if (getActiveSupabase()) {
      pullFromSupabase().then(() => render());
    }
