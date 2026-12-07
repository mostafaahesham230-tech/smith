/* Two languages, one dictionary. Arabic is the original; the English is written, not translated word for word. */
(function () {
  'use strict';
  var DICT = {
    ar: {
      brand_sub: 'كافيه آند كيتشن',
      table_word: 'ترابيزة', table_n: 'ترابيزة {n}',
      currency: 'ج.م',
      back: 'رجوع', close: 'قفل', save: 'حفظ', delete: 'حذف', edit: 'تعديل', add: 'ضيف',
      cancel: 'إلغاء', all: 'الكل', yes: 'أيوه', no: 'لأ',
      st_new: 'جديد', st_cooking: 'بيتحضر', st_ready: 'جاهز', st_served: 'اتقدّم', st_canceled: 'ملغي',
      role_manager: 'مدير', role_cashier: 'كاشير', role_kitchen: 'مطبخ', role_waiter: 'ويتر',

      cu_pick_title: 'إنت قاعد فين؟',
      cu_pick_sub: 'دوس على ترابيزتك، أو افتح الكود اللي عليها. الترابيزات اللي لونها باهت فيها طلب شغال دلوقتي.',
      legend_free: 'فاضية', legend_busy: 'فيها طلب', legend_mine: 'ترابيزتك',
      cu_continue: 'كمّل للمنيو · ترابيزة {n}',
      cu_search_ph: 'دوّر على صنف',
      cu_results: '{n} نتيجة',
      cu_out: 'خلص',
      cu_cart_empty_t: 'السلة فاضية',
      cu_cart_empty_s: 'اختار حاجة من المنيو الأول.',
      cu_open_menu: 'افتح المنيو',
      cu_mode_list: 'قائمة', cu_mode_photos: 'صور', cu_open: 'افتح', cu_none: 'مفيش أصناف في القسم ده دلوقتي.',
      cu_change_table: 'غيّر الترابيزة',
      cu_note_label: 'ملاحظة للمطبخ (اختياري)',
      cu_note_ph: 'مثال: من غير بصل، والطلب كله مع بعض',
      cu_subtotal: 'المجموع', cu_service: 'خدمة {n}%', cu_tax: 'ضريبة {n}%', cu_total: 'الإجمالي',
      ft_addr: '٣ شارع سمير مختار، متفرع من شارع نبيل الوقاد، أرض الجولف، مدينة نصر',
      ft_social: '@the_smith_cafe',
      bk_h: 'احجز ترابيزة',
      bk_lead: 'الحجز بيتسجل على الجهاز، وبتبعته لهم على واتساب عشان يستلموه.',
      bk_lead_live: 'الحجز بيوصل للكافيه على طول، وأي حد في الاستاف بيشوفه من أي جهاز.',
      ad_signin_s_orders: 'الطلبات بتظهر بعد تسجيل الدخول بحساب الاستاف.',
      ad_signin_s_panel: 'كل حاجة في اللوحة بتظهر بعد تسجيل الدخول بحساب الاستاف.',
      ad_signin_s_staff: 'حساب الاستاف بيفتح شاشة المطبخ أو لوحة التحكم حسب صلاحية الحساب.',
      ad_no_access: 'الحساب ده مش عليه صلاحية. كلّم صاحب المكان.',
      ad_staff_live: 'الموظفين اللي بيقدروا يدخلوا هما الحسابات اللي على السيرفر. مفيش لستة هنا تتحرر.',
      bk_name: 'الاسم', bk_phone: 'الموبايل', bk_party: 'عدد الأفراد', bk_date: 'التاريخ', bk_time: 'الوقت',
      bk_note: 'ملاحظات (اختياري)', bk_send: 'تأكيد الحجز',
      bk_err_name: 'اكتب الاسم، حرفين على الأقل.', bk_err_phone: 'رقم الموبايل مش مظبوط.',
      bk_sending: 'بنبعت الحجز…', bk_err_net: 'مقدرناش نوصل للحجز دلوقتي. جرب تاني بعد لحظة.', bk_err_rate: 'في كذا حجز من نفس الرقم في وقت قصير. جرب بعد شوية أو كلمنا على 01092215373.', bk_err_past: 'التاريخ ده عدى. اختار يوم تاني.', bk_err_phone_srv: 'الرقم ده مش مقبول. اكتب رقم موبايل صح.',
      bk_err_party: 'من فرد لـ ٢٠ فرد.', bk_err_date: 'اختار تاريخ من النهارده لحد ٦٠ يوم.',
      bk_err_time: 'الوقت ده مش متاح. اختار وقت تاني.',
      bk_done_t: 'تم الحجز',
      bk_wa: 'ابعت الحجز على واتساب', bk_again: 'حجز تاني', bk_guests: 'أفراد',
      bk_sum: 'ملخص الحجز', bk_when: 'الميعاد', bk_who: 'باسم',
      ad_signin_t: 'دخول الاستاف', ad_signin_s: 'الحجوزات بتظهر بعد تسجيل الدخول بحساب الاستاف.', ad_email: 'الإيميل', ad_pass: 'كلمة السر', ad_signin_btn: 'دخول', ad_signin_wait: 'بيتحقق…', ad_signin_bad: 'الإيميل أو كلمة السر غلط.', ad_signin_net: 'مش قادر أوصل للسيرفر. جرّب تاني.', ad_signout: 'خروج', ad_signed: 'داخل باسم',
      tab_res: 'الحجوزات', bk_st_new: 'جديد', bk_st_confirmed: 'مؤكد', bk_st_canceled: 'ملغي',
      bk_empty: 'مفيش حجوزات لسه.', bk_confirm: 'تأكيد', bk_cancel: 'إلغاء', bk_none: 'مفيش حجوزات في الفلتر ده.',
      cu_send: 'ابعت الطلب للمطبخ', cu_choose_table: 'اختار ترابيزة الأول',
      cu_more_items: 'زوّد أصناف', cu_review: 'راجع الطلب', cu_items_n: '{n} صنف',
      cu_order_again: 'اطلب حاجة تانية',
      cu_name_label: 'الاسم', cu_name_ph: 'اكتب اسمك',
      cu_table_label: 'رقم الترابيزة', cu_table_ph: 'مثال: 7',
      cu_need_name: 'اكتب اسمك الأول.', cu_need_table: 'اكتب رقم الترابيزة.',
      cu_menu_off_t: 'المنيو مش راضي يفتح دلوقتي', cu_menu_off_s: 'جرب تاني بعد لحظة، أو نادي على حد من الفريق.', cu_retry: 'جرب تاني',
      cu_req: 'مطلوب', cu_opt: 'اختياري',
      cu_pick_exact: 'اختار {n}', cu_pick_range: 'من {min} لـ {max}', cu_pick_min: 'اختار {n} على الأقل',
      cu_pick_hint: 'اختار {n} من "{g}" الأول.',
      cu_pick_full: 'الحد {n} خلاص — شيل واحد قبل ما تزود.',
      cu_sending: 'بنبعت الطلب…',
      cu_send_fail: 'الطلب ما اتبعتش',
      cu_fail_rate: 'في طلبات كتير على الترابيزة دي دلوقتي. استنى دقيقة وجرب تاني — طلبك زي ما هو في السلة.',
      cu_fail_closed: 'المطبخ مش بيستقبل طلبات دلوقتي. جرب بعد شوية — طلبك محفوظ في السلة.',
      cu_fail_net: 'النت قطع قبل ما الطلب يوصل. جرب تاني — طلبك محفوظ في السلة.',
      cu_fail_server: 'السيرفر رفض الطلب. جرب تاني، ولو حصل تاني قول للويتر — طلبك محفوظ في السلة.',
      cu_hi: 'أهلاً {n}',
      cu_track: 'متابعة الطلب', cu_order_word: 'طلب',
      cu_opened: 'اتفتح {t}', cu_your_order: 'طلبك', cu_service_and_tax: 'خدمة وضريبة',
      cu_loading_t: 'بنجيب طلبك…', cu_loading_s: 'ثانية واحدة.',
      cu_not_found_t: 'مش لاقيين الطلب',
      cu_not_found_s: 'يمكن اللينك قديم، أو الطلب اتمسح من الجهاز ده.',
      cu_canceled: 'الطلب ده اتلغى. كلم الويتر لو محتاج حاجة.',
      st1_t: 'استلمنا طلبك', st1_d: 'وصل المطبخ',
      st2_t: 'بيتحضر', st2_d: 'الشيف شغال عليه',
      st3_t: 'جاهز', st3_d: 'في الطريق لترابيزتك',
      st4_t: 'وصل', st4_d: 'بالهنا والشفا',
      cu_now: 'دلوقتي · {t}', cu_qty: 'الكمية', cu_add_cart: 'ضيف للسلة',
      cu_choose_up_to: 'اختار لحد {n}', cu_menu: 'المنيو', cu_cart: 'السلة',
      cu_prices_note: 'الأسعار قبل الخدمة والضريبة',
      cu_added: 'اتضاف للسلة',

      kt_live: 'بث مباشر', kt_working: 'شغال دلوقتي: {n}', kt_tables: 'الترابيزات {n}',
      kt_start: 'ابدأ التحضير', kt_ready_btn: 'جاهز', kt_serve: 'اتقدّم',
      kt_none: 'مفيش طلبات هنا', kt_out: 'آخر الطلبات اللي خرجت', kt_none_yet: 'لسه مفيش',
      kt_fail: 'السيرفر مرفضش التحديث، رجّعنا الطلب مكانه. جرّب تاني.', kt_retry: 'جرّب تاني',
      kt_lost: 'الجلسة خلصت - الطلبات مش بتتحفظ. سجّل الدخول تاني.', kt_signin: 'سجّل الدخول',
      ad_loading: 'بنجيب من السيرفر…', ad_staff_add: '+ موظف', ad_staff_none: 'مفيش موظفين غيرك لحد دلوقتي.', ad_staff_owner: 'شاشة الموظفين للمالك بس. الحساب ده مش مالك.', ad_staff_net: 'مقدرناش نجيب قايمة الموظفين. جرّب تاني.', ad_staff_fail: 'مقدرناش نحفظ التغيير على الموظف. جرّب تاني.', ad_staff_on: 'شغال', ad_staff_off: 'موقوف', ad_staff_bad: 'اكتب إيميل صح وكلمة سر ٨ حروف على الأقل.', ad_staff_pass_note: 'كلمة السر دي بتتكتب مرة واحدة هنا وبتتقفل، مش بتظهر تاني. سلّمها للموظف بنفسك.', ad_role_owner: 'مالك', ad_role_kitchen: 'مطبخ', ad_menu_net: 'مقدرناش نجيب المنيو من السيرفر. جرّب تاني.', ad_menu_session: 'الجلسة خلصت. سجّل الدخول تاني عشان تشوف المنيو.', ad_menu_save_fail: 'مقدرناش نحفظ التغيير. جرّب تاني.', ad_menu_srv_note: 'المنيو ده هو اللي على السيرفر، واللي بتضيفه هنا هو اللي العميل يقدر يطلبه. الإخفاء بيشيل الصنف من المنيو من غير ما يمسحه.',
      ad_status_fail: 'السيرفر مرفضش تحديث الحالة، والطلب رجع لحالته اللي كان عليها.', ad_retry: 'جرّب تاني',

      ad_admin: 'لوحة التحكم',
      tab_orders: 'الطلبات', tab_menu: 'المنيو', tab_staff: 'الموظفين',
      tab_tables: 'الترابيزات', tab_stats: 'الإحصائيات', tab_settings: 'الإعدادات',
      kpi_open: 'طلب شغال', kpi_today: 'طلب النهاردة', kpi_revenue: 'إيراد النهاردة', kpi_avg: 'متوسط الفاتورة',
      ad_search_orders: 'دوّر برقم الطلب أو الترابيزة',
      ad_n_orders: '{n} طلب', ad_no_orders: 'مفيش طلبات بالفلتر ده.',
      ad_move_to: 'انقله لـ{status}', ad_cancel_order: 'إلغاء الطلب', ad_movement: 'الحركة',
      ad_note_prefix: 'ملاحظة: {t}',
      ad_opts: 'اختيارات الصنف', ad_opts_add_group: 'أضف مجموعة', ad_opts_group_name: 'اسم المجموعة',
      ad_opts_required: 'إجباري', ad_opts_min: 'أقل عدد', ad_opts_max: 'أقصى عدد', ad_opts_no_max: 'من غير حد',
      ad_opts_add_option: 'أضف اختيار', ad_opts_option_name: 'اسم الاختيار', ad_opts_price: 'الزيادة',
      ad_opts_delete: 'امسح المجموعة', ad_opts_delete_q: 'المجموعة وكل اختياراتها بيتمسحوا مع بعض. متأكد؟',
      ad_opts_detach: 'افصل عن الصنف', ad_opts_detach_q: 'المجموعة واختياراتها هيفضلوا موجودين، بس مش هيظهروا على الصنف ده. تمام؟',
      ad_opts_move: 'المجموعة', ad_opts_none: 'مفيش اختيارات على الصنف ده.',
      ad_opts_off: 'الصنف متوقف، فاختياراته مش ظاهرة للضيف. رجّعه الأول.',
      ad_opts_note: 'ده اللي الضيف بيشوفه تحت الصنف، والخادم هو اللي بيرفض أو بيقبل.',
      ad_opts_hidden: 'مخفي', ad_opts_hidden_note: 'الاختيارات المخفية مش بتظهر للضيف. «رجّعه» بيرجّعها.',
      ad_add_cat: '+ قسم', ad_add_item: '+ صنف',
      ad_menu_note: 'أي تعديل هنا بيظهر في منيو العميل على طول. الأسعار بالجنيه.',
      ad_cats: 'أقسام المنيو', ad_items_n: '{n} صنف',
      ad_hide: 'وقّفه', ad_show: 'رجّعه',
      ad_new_cat: 'قسم جديد', ad_edit_cat: 'تعديل قسم',
      ad_name: 'الاسم', ad_name_en: 'الاسم بالإنجليزي', ad_desc: 'الوصف',
      ad_price: 'السعر', ad_section: 'القسم',
      ad_available: 'متاح في المنيو', ad_from: 'السعر "من" (بيبدأ من)',
      ad_extras: 'إضافات (اختياري)',
      ad_extras_hint: 'كل مجموعة في سطر "الاسم|أقصى عدد"، وتحتها الاختيارات بمسافة قبلها "الاسم|السعر".',
      ad_new_item: 'صنف جديد', ad_edit_item: 'تعديل صنف',
      ad_req: 'الاسم والسعر مطلوبين.',
      ad_delete_item_q: 'تحذف "{name}"؟',
      ad_delete_cat_q: 'القسم فيه {n} صنف. تحذفهم كلهم؟',
      ad_team: 'الموظفين', ad_n_staff: '{n} موظف',
      ad_add_staff: 'ضيف موظف', ad_role: 'الدور', ad_active: 'شغال',
      ad_delete_staff_q: 'تحذف {name}؟',
      ad_roles: 'الأدوار والصلاحيات',
      ad_roles_note: 'الصلاحيات بتتخزن مع بيانات الموقع. الدخول بحساب استاف على السيرفر، والبيانات كلها عليه.',
      perm_orders: 'الطلبات', perm_menu: 'المنيو', perm_staff: 'الموظفين',
      perm_tables: 'الترابيزات', perm_stats: 'الإحصائيات', perm_settings: 'الإعدادات',
      ad_tables_title: 'الترابيزات والأكواد',
      ad_tables_hint: 'كل كود بيفتح منيو الترابيزة على موبايل العميل. اطبعهم وحطهم على الترابيزات.',
      ad_print: 'اطبع الأكواد', ad_no_tables: 'مفيش ترابيزات لسه.',
      tab_pay: 'الدفع',
      pr_title: 'أكواد ترابيزات The Smith', pr_scan: 'امسح الكود تطلب من موبايلك', pr_none: 'مفيش أكواد محفوظة. افتح الترابيزات من اللوحة واطبعها من هناك.', pr_back: 'رجوع',
      ad_tables_note: 'الأكواد بتتولد جوه الصفحة من غير أي خدمة خارجية، ومربوطة بالعنوان اللي الموقع مفتوح منه. لو الموقع اتنقل على دومين تاني، بتتولد من جديد لوحدها.',
      ad_add_table: '+ ترابيزة', ad_open: 'افتح', ad_link: 'لينك', ad_copied: 'اتنسخ',
      ad_copy_prompt: 'انسخ اللينك:', ad_delete_table_q: 'تحذف ترابيزة {n}؟',
      ad_busy: 'فيها طلب', ad_seats: '{n} كراسي',
      ad_last7: 'آخر ٧ أيام', ad_orders_word: 'عدد الطلبات',
      ad_busiest: 'أعلى يوم: {n} طلب.', ad_by_hour: 'النهاردة بالساعة', ad_top: 'أشهر الأصناف',
      ad_n_ordered: '{n} طلب',
      ad_settings_note: 'اللوحة بتتفتح بحساب استاف بعد تسجيل الدخول، والحجوزات والطلبات بتتقري من السيرفر.',
      ad_account: 'الحساب', ad_service_pct: 'الخدمة %', ad_tax_pct: 'الضريبة %',
      ad_auto: 'المطبخ يحرّك الطلبات تلقائيًا',
      ad_sec_new: 'ثواني "جديد"', ad_sec_cook: 'ثواني "بيتحضر"', ad_sec_ready: 'ثواني "جاهز"',
      ad_data: 'بيانات الموقع',
      ad_data_note: 'الطلبات والمنيو والتعديلات محفوظة في المتصفح ده لوحده. المسح بيرجّع المنيو الأساسي.',
      ad_data_note_live: 'الطلبات بتيجي من قاعدة البيانات على طول. المنيو والتعديلات محفوظة على الجهاز ده.',
      ad_reset: 'رجّع البيانات الأساسية', ad_reset_q: 'تمسح كل الطلبات والتعديلات وترجع للبداية؟',
      ad_kitchen_link: 'شاشة المطبخ', ad_customer_link: 'منيو العميل',
      cu_from: 'من',
      cu_entry: 'المدخل',
      lg_more: 'صنف كمان',
      lg_next_t: 'للفطار والبرانش',
      lg_whatsapp: 'كلمنا على واتساب',
      ad_out: 'مش متاح',
      ad_empty_cat: 'القسم ده فاضي. ضيف صنف.',
      days: ['أحد', 'اتنين', 'تلات', 'أربع', 'خميس', 'جمعة', 'سبت'],
      today: 'النهاردة', yesterday: 'امبارح',

      lg_nav_menu: 'المنيو', lg_nav_place: 'المكان', lg_nav_gallery: 'الصور', lg_nav_where: 'مكانا', lg_nav_app: 'النظام',
      lg_hero_t1: 'الفطار هنا', lg_hero_t2: 'بقى', lg_hero_em: 'طقس',
      lg_hero_lead: 'ستايل بريطاني قديم، وأكل بمستوى عالمي. في أرض الجولف.',
      lg_hero_cta: 'شوف المنيو', lg_hero_cta2: 'اطلب من الترابيزة',
      lg_place_eyebrow: 'THE PLACE', lg_place_h: 'مكان له شخصية',
      lg_place_lead: 'أول كافيه بيقدّم فكرة British Vintage lifestyle بجودة أكل عالمية. خشب غامق، لمبات أمبر، وأحمر على الحيطة.',
      lg_place_p1: 'الصبح: ضوء، فطار على الترابيزة، وقهوة على مهل.',
      lg_place_p2: 'بالليل: لمبات دافية، وبار، وأكل يتشارك.',
      lg_place_q: 'فطار وبرانش، وويكند زحمة.',
      lg_room_eyebrow: 'THE ROOM',
      lg_room_h: 'الغرفة',
      lg_room_lead: 'طوب مكشوف، بنش أحمر، ولمبات أمبر معلّقة. الستايل البريطاني القديم هو اللي بيعمل الجو، مش ديكور على الحيطة.',
      lg_room_c1: 'الصالة والبنش الأحمر',
      lg_room_c2: 'اللافتة على الطوب',
      lg_room_c3: 'قهوة على حيطة الطوب',
      lg_room_p1: 'أول كافيه بيقدّم فكرة British Vintage lifestyle مع أكل عالمي بجودة عالية.',
      lg_room_p2: 'في أرض الجولف، واحدة من أقدم وأجمل بقاع مصر الجديدة. الغرفة معمولة عشان تاخدك لزمن تاني وترجّع الذكريات شغالة.',
      lg_menu_eyebrow: 'THE MENU', lg_menu_h: 'المنيو',
      lg_menu_lead: '{n} صنف في {c} قسم، بأسعارنا زي ما هي.',
      lg_menu_note: 'الأسعار قبل خدمة {s}% وضريبة {t}%.',
      lg_gallery_eyebrow: 'FROM THE KITCHEN', lg_gallery_h: 'من المطبخ',
      lg_where_eyebrow: 'FIND US', lg_where_h: 'أرض الجولف',
      lg_address: 'العنوان', lg_address_v: '٣ شارع سمير مختار، متفرع من شارع نبيل الوقاد، أرض الجولف، مدينة نصر، القاهرة',
      lg_phone: 'التليفون', lg_instagram: 'إنستجرام',
      lg_call: 'اتصل بينا', lg_map: 'افتح على الخريطة',
      lg_app_eyebrow: 'THE SYSTEM', lg_app_h: 'الطلب من الترابيزة',
      lg_app_lead: 'تلات شاشات: العميل بيطلب من موبايله، المطبخ بيستلم، وإنتم بتديروا المنيو والترابيزات والإحصائيات. جرّبهم من هنا.',
      lg_door1_t: 'منيو العميل', lg_door1_s: 'اختار ترابيزة، ضيف للسلة، وتابع الطلب', lg_door1_go: 'افتح المنيو',
      lg_door2_t: 'شاشة المطبخ', lg_door2_s: 'الطلبات في تلات أعمدة، دوسة واحدة بتنقلها', lg_door2_go: 'افتح المطبخ',
      lg_door3_t: 'لوحة التحكم', lg_door3_s: 'الطلبات، المنيو، الموظفين، الترابيزات والأكواد، الإحصائيات', lg_door3_go: 'افتح اللوحة',
      lg_app_note: 'الشاشات دي شغالة فعلاً على نفس الموقع. الحالة محفوظة في المتصفح، والتابات بتتزامن مع بعض على نفس الجهاز.',
      lg_app_note_live: 'الشاشات دي شغالة على نفس البيانات. الطلب بيوصل المطبخ والكاشير على أي جهاز، والحالة بتتحدّث عند الكل.',
      lg_close_h: 'اللي شفته شغال كده في كافيهكم',
      lg_pt1_t: 'العميل يطلب من الترابيزة', lg_pt1_d: 'يفتح المنيو من الكود اللي على الترابيزة، ويختار، ويبعت. من غير ما يستنى حد.',
      lg_pt2_t: 'المطبخ يشوف الطلب فورًا', lg_pt2_d: 'الطلبات بالترتيب على الشاشة، في الفطار والويكند كمان.',
      lg_pt3_t: 'العميل يتابع طلبه', lg_pt3_d: 'لينك بيوريه الطلب وصل لفين.',
      lg_pt4_t: 'إنتم تتحكموا في كل حاجة', lg_pt4_d: 'المنيو والأسعار بيتعدلوا من لوحة التحكم، مع الموظفين والأدوار وتقرير بأشهر صنف ووقت الزحمة.',
      lg_foot: 'The Smith · كافيه آند كيتشن — أرض الجولف، مدينة نصر.'
    },
    en: {
      brand_sub: 'Cafe & Kitchen',
      table_word: 'Table', table_n: 'Table {n}',
      currency: 'EGP',
      back: 'Back', close: 'Close', save: 'Save', delete: 'Delete', edit: 'Edit', add: 'Add',
      cancel: 'Cancel', all: 'All', yes: 'Yes', no: 'No',
      st_new: 'New', st_cooking: 'In the kitchen', st_ready: 'Ready', st_served: 'Served', st_canceled: 'Cancelled',
      role_manager: 'Manager', role_cashier: 'Cashier', role_kitchen: 'Kitchen', role_waiter: 'Waiter',

      cu_pick_title: 'Where are you sitting?',
      cu_pick_sub: 'Tap your table, or open the code on it. Faded tables have an order running right now.',
      legend_free: 'Free', legend_busy: 'Order running', legend_mine: 'Your table',
      cu_continue: 'Continue to the menu · Table {n}',
      cu_search_ph: 'Search the menu',
      cu_results: '{n} results',
      cu_out: 'Sold out',
      cu_cart_empty_t: 'Your cart is empty',
      cu_cart_empty_s: 'Pick something from the menu first.',
      cu_open_menu: 'Open the menu',
      cu_mode_list: 'List', cu_mode_photos: 'Photos', cu_open: 'Open', cu_none: 'Nothing in this section right now.',
      cu_change_table: 'Change table',
      cu_note_label: 'A note for the kitchen (optional)',
      cu_note_ph: 'e.g. no onion, and please send it all together',
      cu_subtotal: 'Subtotal', cu_service: 'Service {n}%', cu_tax: 'VAT {n}%', cu_total: 'Total',
      ft_addr: '3 Samir Mokhtar St, off Nabil El Waqqad St, Ard El Golf, Nasr City',
      ft_social: '@the_smith_cafe',
      bk_h: 'Book a table',
      bk_lead: 'The booking is saved on this device, then you send it to them on WhatsApp so they get it.',
      bk_lead_live: 'Your booking goes straight to the cafe, and any staff member sees it from any device.',
      ad_signin_s_orders: 'Orders appear after you sign in with a staff account.',
      ad_signin_s_panel: 'Everything in this panel appears after you sign in with a staff account.',
      ad_signin_s_staff: 'A staff account opens the kitchen screen or the admin panel, depending on its role.',
      ad_no_access: 'This account has no access. Ask the owner.',
      ad_staff_live: 'The people who can sign in are the accounts on the server. There is no roster to edit here.',
      bk_name: 'Name', bk_phone: 'Phone', bk_party: 'Party size', bk_date: 'Date', bk_time: 'Time',
      bk_note: 'Notes (optional)', bk_send: 'Confirm booking',
      bk_err_name: 'Enter a name, two letters or more.', bk_err_phone: 'That phone number does not look right.',
      bk_sending: 'Sending…', bk_err_net: 'We could not reach the booking system. Try again in a moment.', bk_err_rate: 'Several bookings came from this number in a short time. Try again shortly or call 01092215373.', bk_err_past: 'That date has passed. Pick another day.', bk_err_phone_srv: 'That number was not accepted. Enter a working mobile number.',
      bk_err_party: 'From 1 to 20 guests.', bk_err_date: 'Pick a date from today up to 60 days.',
      bk_err_time: 'That time is not available. Pick another.',
      bk_done_t: 'Booked',
      bk_wa: 'Send the booking on WhatsApp', bk_again: 'Book another', bk_guests: 'guests',
      bk_sum: 'Booking summary', bk_when: 'When', bk_who: 'Name',
      ad_signin_t: 'Staff sign-in', ad_signin_s: 'Bookings appear after you sign in with a staff account.', ad_email: 'Email', ad_pass: 'Password', ad_signin_btn: 'Sign in', ad_signin_wait: 'Checking…', ad_signin_bad: 'Wrong email or password.', ad_signin_net: 'Cannot reach the server. Try again.', ad_signout: 'Sign out', ad_signed: 'Signed in as',
      tab_res: 'Bookings', bk_st_new: 'New', bk_st_confirmed: 'Confirmed', bk_st_canceled: 'Canceled',
      bk_empty: 'No bookings yet.', bk_confirm: 'Confirm', bk_cancel: 'Cancel', bk_none: 'No bookings in this filter.',
      cu_send: 'Send to the kitchen', cu_choose_table: 'Choose your table first',
      cu_more_items: 'Add more', cu_review: 'Review order', cu_items_n: '{n} items',
      cu_order_again: 'Order something else',
      cu_name_label: 'Name', cu_name_ph: 'Your name',
      cu_table_label: 'Table number', cu_table_ph: 'e.g. 7',
      cu_need_name: 'Add your name first.', cu_need_table: 'Add your table number.',
      cu_menu_off_t: 'The menu will not load right now', cu_menu_off_s: 'Try again in a moment, or call someone from the team.', cu_retry: 'Try again',
      cu_req: 'Required', cu_opt: 'Optional',
      cu_pick_exact: 'Pick {n}', cu_pick_range: '{min} to {max}', cu_pick_min: 'Pick at least {n}',
      cu_pick_hint: 'Pick {n} from "{g}" first.',
      cu_pick_full: 'That is the limit ({n}) - remove one first.',
      cu_sending: 'Sending…',
      cu_send_fail: 'The order did not go through',
      cu_fail_rate: 'Too many orders on this table right now. Wait a minute and try again - your order is still in the cart.',
      cu_fail_closed: 'The kitchen is not taking orders right now. Try again shortly - your order is still in the cart.',
      cu_fail_net: 'The connection dropped before the order arrived. Try again - your order is still in the cart.',
      cu_fail_server: 'The server refused the order. Try again, and if it happens twice tell your waiter - your order is still in the cart.',
      cu_hi: 'Hello {n}',
      cu_track: 'Order tracking', cu_order_word: 'Order',
      cu_opened: 'Opened {t}', cu_your_order: 'Your order', cu_service_and_tax: 'Service and VAT',
      cu_loading_t: 'Loading your order…', cu_loading_s: 'One moment.',
      cu_not_found_t: 'We can\u2019t find that order',
      cu_not_found_s: 'The link may be old, or the order was cleared on this device.',
      cu_canceled: 'This order was cancelled. Ask a waiter if you need anything.',
      st1_t: 'Order received', st1_d: 'It is with the kitchen',
      st2_t: 'Being prepared', st2_d: 'The chef is on it',
      st3_t: 'Ready', st3_d: 'On its way to your table',
      st4_t: 'Served', st4_d: 'Enjoy',
      cu_now: 'Now · {t}', cu_qty: 'Quantity', cu_add_cart: 'Add to cart',
      cu_choose_up_to: 'Choose up to {n}', cu_menu: 'Menu', cu_cart: 'Cart',
      cu_prices_note: 'Prices before service and VAT',
      cu_added: 'Added to your cart',

      kt_live: 'Live', kt_working: 'Running now: {n}', kt_tables: 'Tables {n}',
      kt_start: 'Start cooking', kt_ready_btn: 'Mark ready', kt_serve: 'Served',
      kt_none: 'No tickets here', kt_out: 'Recently served', kt_none_yet: 'Nothing yet',
      kt_fail: 'The server refused the update, so the ticket went back.', kt_retry: 'Try again',
      kt_lost: 'The session has ended - orders are not being saved. Sign in again.', kt_signin: 'Sign in',
      ad_loading: 'Loading from the server…', ad_staff_add: '+ Staff', ad_staff_none: 'No one but you so far.', ad_staff_owner: 'The staff screen is for the owner. This account is not the owner.', ad_staff_net: 'Could not load the staff list. Try again.', ad_staff_fail: 'Could not save that change. Try again.', ad_staff_on: 'Active', ad_staff_off: 'Paused', ad_staff_bad: 'Enter a working email and a password of at least 8 characters.', ad_staff_pass_note: 'This password is typed here once and stored; it is never shown again. Hand it to them yourself.', ad_role_owner: 'Owner', ad_role_kitchen: 'Kitchen', ad_menu_net: 'Could not load the menu from the server. Try again.', ad_menu_session: 'The session has ended. Sign in again to see the menu.', ad_menu_save_fail: 'Could not save that change. Try again.', ad_menu_srv_note: 'This is the server menu, and anything added here is what a guest can order. Hiding takes an item off the menu without deleting it.',
      ad_status_fail: 'The server refused the status change, so the order went back to where it was.', ad_retry: 'Try again',

      ad_admin: 'Admin',
      tab_orders: 'Orders', tab_menu: 'Menu', tab_staff: 'Team',
      tab_tables: 'Tables', tab_stats: 'Insights', tab_settings: 'Settings',
      kpi_open: 'Open orders', kpi_today: 'Orders today', kpi_revenue: 'Revenue today', kpi_avg: 'Average ticket',
      ad_search_orders: 'Search by order number or table',
      ad_n_orders: '{n} orders', ad_no_orders: 'No orders match this filter.',
      ad_move_to: 'Move to {status}', ad_cancel_order: 'Cancel order', ad_movement: 'History',
      ad_note_prefix: 'Note: {t}',
      ad_opts: 'Item options', ad_opts_add_group: 'Add a group', ad_opts_group_name: 'Group name',
      ad_opts_required: 'Required', ad_opts_min: 'Min picks', ad_opts_max: 'Max picks', ad_opts_no_max: 'no cap',
      ad_opts_add_option: 'Add a choice', ad_opts_option_name: 'Choice name', ad_opts_price: 'Adds',
      ad_opts_delete: 'Delete the group', ad_opts_delete_q: 'The group and all its choices go together. Sure?',
      ad_opts_detach: 'Detach from the item', ad_opts_detach_q: 'The group and its choices are kept, they just stop showing on this item. Sure?',
      ad_opts_move: 'Group', ad_opts_none: 'This item has no options.',
      ad_opts_off: 'The item is unavailable, so its options are not shown to a guest. Bring it back first.',
      ad_opts_note: 'This is what a guest sees under the item, and the server is what accepts or refuses it.',
      ad_opts_hidden: 'Hidden', ad_opts_hidden_note: 'A hidden choice is not shown to a guest. Bring it back brings it back.',
      ad_add_cat: '+ Section', ad_add_item: '+ Item',
      ad_menu_note: 'Every change here appears in the guest menu at once. Prices in EGP.',
      ad_cats: 'Menu sections', ad_items_n: '{n} items',
      ad_hide: 'Hide', ad_show: 'Show',
      ad_new_cat: 'New section', ad_edit_cat: 'Edit section',
      ad_name: 'Name', ad_name_en: 'English name', ad_desc: 'Description',
      ad_price: 'Price', ad_section: 'Section',
      ad_available: 'Available on the menu', ad_from: '"From" price (starts at)',
      ad_extras: 'Options (optional)',
      ad_extras_hint: 'One line per group: "name|max choices", then its options on indented lines: "name|price".',
      ad_new_item: 'New item', ad_edit_item: 'Edit item',
      ad_req: 'A name and a price are required.',
      ad_delete_item_q: 'Delete "{name}"?',
      ad_delete_cat_q: 'This section holds {n} items. Delete them too?',
      ad_team: 'Team', ad_n_staff: '{n} people',
      ad_add_staff: 'Add a team member', ad_role: 'Role', ad_active: 'Active',
      ad_delete_staff_q: 'Remove {name}?',
      ad_roles: 'Roles and permissions',
      ad_roles_note: 'Permissions are stored with the site data. Sign-in is a staff account on the server, and the data lives there.',
      perm_orders: 'Orders', perm_menu: 'Menu', perm_staff: 'Team',
      perm_tables: 'Tables', perm_stats: 'Insights', perm_settings: 'Settings',
      ad_tables_title: 'Tables and QR codes',
      ad_tables_hint: 'Each code opens that table\u2019s menu on a guest phone. Print them and put one on every table.',
      ad_print: 'Print the codes', ad_no_tables: 'No tables yet.',
      tab_pay: 'Payment',
      pr_title: 'The Smith table codes', pr_scan: 'Scan the code and order from your phone', pr_none: 'No codes saved. Open Tables in the panel and print them from there.', pr_back: 'Back',
      ad_tables_note: 'The codes are generated inside this page, with no outside service, and point at the address the site is served from. Move the site to another domain and they regenerate on their own.',
      ad_add_table: '+ Table', ad_open: 'Open', ad_link: 'Link', ad_copied: 'Copied',
      ad_copy_prompt: 'Copy this link:', ad_delete_table_q: 'Delete table {n}?',
      ad_busy: 'order running', ad_seats: '{n} seats',
      ad_last7: 'Last 7 days', ad_orders_word: 'Orders',
      ad_busiest: 'Busiest day: {n} orders.', ad_by_hour: 'Today by hour', ad_top: 'Best sellers',
      ad_n_ordered: '{n} ordered',
      ad_settings_note: 'This panel opens with a staff account after sign-in, and bookings and orders are read from the server.',
      ad_account: 'Charges', ad_service_pct: 'Service %', ad_tax_pct: 'VAT %',
      ad_auto: 'Kitchen advances tickets on its own',
      ad_sec_new: 'Seconds in "New"', ad_sec_cook: 'Seconds in "In the kitchen"', ad_sec_ready: 'Seconds in "Ready"',
      ad_data: 'Site data',
      ad_data_note: 'Orders, menu and edits live in this browser only. Clearing them restores the starting menu.',
      ad_data_note_live: 'Orders come from the database live. Menu and edits stay on this device.',
      ad_reset: 'Reset the data', ad_reset_q: 'Clear every order and edit, and start over?',
      ad_kitchen_link: 'Kitchen screen', ad_customer_link: 'Guest menu',
      cu_from: 'from',
      cu_entry: 'Entrance',
      lg_more: 'more',
      lg_next_t: 'For breakfast and brunch',
      lg_whatsapp: 'Message us on WhatsApp',
      ad_out: 'hidden',
      ad_empty_cat: 'This section is empty. Add an item.',
      days: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      today: 'Today', yesterday: 'Yesterday',

      lg_nav_menu: 'Menu', lg_nav_place: 'The place', lg_nav_gallery: 'Kitchen', lg_nav_where: 'Find us', lg_nav_app: 'The system',
      lg_hero_t1: 'Breakfast here', lg_hero_t2: 'is a', lg_hero_em: 'ritual',
      lg_hero_lead: 'Old British style, food at world level. In Ard El Golf.',
      lg_hero_cta: 'See the menu', lg_hero_cta2: 'Order from your table',
      lg_place_eyebrow: 'THE PLACE', lg_place_h: 'A room with a character',
      lg_place_lead: 'The first cafe in Cairo to serve the British vintage idea with food at a world level. Dark wood, amber light, red on the wall.',
      lg_place_p1: 'Morning: daylight, breakfast on the table, coffee without rushing.',
      lg_place_p2: 'Evening: warm lamps, the bar, and plates to share.',
      lg_place_q: 'Breakfast, brunch, and a full weekend.',
      lg_room_eyebrow: 'THE ROOM',
      lg_room_h: 'The room',
      lg_room_lead: 'Exposed brick, a red banquette, amber pendants overhead. The British vintage idea is what makes the room, not decoration on a wall.',
      lg_room_c1: 'The room and the red banquette',
      lg_room_c2: 'The sign on the brick',
      lg_room_c3: 'Coffee against the brick wall',
      lg_room_p1: 'The first cafe to serve the British vintage idea with international food at a high standard.',
      lg_room_p2: 'In Ard El Golf, one of the oldest and best-loved corners of Heliopolis. The room is built to take you back in time and put memories on replay.',
      lg_menu_eyebrow: 'THE MENU', lg_menu_h: 'The menu',
      lg_menu_lead: '{n} dishes across {c} sections, at our own prices.',
      lg_menu_note: 'Prices before {s}% service and {t}% VAT.',
      lg_gallery_eyebrow: 'FROM THE KITCHEN', lg_gallery_h: 'From the kitchen',
      lg_where_eyebrow: 'FIND US', lg_where_h: 'Ard El Golf',
      lg_address: 'Address', lg_address_v: '3 Samir Mokhtar St, off Nabil El Waqqad St, Ard El Golf, Nasr City, Cairo',
      lg_phone: 'Phone', lg_instagram: 'Instagram',
      lg_call: 'Call us', lg_map: 'Open in maps',
      lg_app_eyebrow: 'THE SYSTEM', lg_app_h: 'Ordering from the table',
      lg_app_lead: 'Three screens: guests order from their phone, the kitchen receives it, and you run the menu, the tables and the numbers. Try them here.',
      lg_door1_t: 'Guest menu', lg_door1_s: 'Pick a table, fill the cart, follow the order', lg_door1_go: 'Open the menu',
      lg_door2_t: 'Kitchen screen', lg_door2_s: 'Tickets in three columns, one tap moves them', lg_door2_go: 'Open the kitchen',
      lg_door3_t: 'Admin', lg_door3_s: 'Orders, menu, team, tables and codes, insights', lg_door3_go: 'Open admin',
      lg_app_note: 'These screens are live on this site. State is kept in the browser, and tabs stay in step on the same device.',
      lg_app_note_live: 'These screens run on the same data. An order reaches the kitchen and the counter on any device, and the status updates for everyone.',
      lg_close_h: 'What you just saw, running in your cafe',
      lg_pt1_t: 'Guests order from the table', lg_pt1_d: 'They open the menu from the code on the table, choose, and send. No waiting for anyone.',
      lg_pt2_t: 'The kitchen sees it at once', lg_pt2_d: 'Tickets in order on the screen, breakfast rush and weekends included.',
      lg_pt3_t: 'Guests follow their order', lg_pt3_d: 'A link that shows exactly where the order has got to.',
      lg_pt4_t: 'You control all of it', lg_pt4_d: 'Menu and prices from the admin, with the team, roles, and a report of what sells and when it is busy.',
      lg_foot: 'The Smith · Cafe & Kitchen — Ard El Golf, Nasr City.'
    }
  };

  var KEY = 'smith.lang';
  var listeners = [];
  var lang = 'ar';
  try { lang = localStorage.getItem(KEY) || 'ar'; } catch (e) {}
  if (lang !== 'ar' && lang !== 'en') lang = 'ar';

  function t(key, vars) {
    var table = DICT[lang] || DICT.ar;
    var s = table[key];
    if (s === undefined) s = DICT.ar[key];
    if (s === undefined) return key;
    if (Array.isArray(s)) return s;
    if (vars) Object.keys(vars).forEach(function (k) {
      s = String(s).split('{' + k + '}').join(vars[k]);
    });
    return s;
  }
  function applyDir() {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }
  function set(l) {
    if (l !== 'ar' && l !== 'en') return;
    lang = l;
    try { localStorage.setItem(KEY, l); } catch (e) {}
    applyDir();
    listeners.forEach(function (fn) { try { fn(l); } catch (e) { if (window.console) console.error(e); } });
  }
  applyDir();

  window.I18N = {
    t: t, set: set, get lang() { return lang; },
    dir: function () { return lang === 'ar' ? 'rtl' : 'ltr'; },
    onChange: function (fn) { listeners.push(fn); },
    other: function () { return lang === 'ar' ? 'en' : 'ar'; }
  };

  /* ---------- theme ----------
     dark is the house default; the choice is remembered per visitor and applied in the
     page head before the first paint, so there is no flash and no re-layout. */
  var TKEY = 'smith.theme';
  function themeNow() {
    try { var t = localStorage.getItem(TKEY); return t === 'light' ? 'light' : 'dark'; } catch (e) { return 'dark'; }
  }
  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    document.documentElement.style.colorScheme = t;
  }
  applyTheme(themeNow());
  window.themeSwitch = function (cls) {
    var el = document.createElement('button');
    el.type = 'button';
    el.className = 'themesw ' + (cls || '');
    el.innerHTML = '<svg class="th-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.6 6.6 0 0 0 9.8 9.8z"/></svg>'
      + '<svg class="th-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.2 5.2l1.6 1.6M17.2 17.2l1.6 1.6M18.8 5.2l-1.6 1.6M6.8 17.2l-1.6 1.6"/></svg>';
    function label() {
      var dark = document.documentElement.getAttribute('data-theme') !== 'light';
      var ar = lang === 'ar';
      var name = dark ? (ar ? 'الوضع الفاتح' : 'Light mode') : (ar ? 'الوضع الداكن' : 'Dark mode');
      el.setAttribute('aria-label', name);
      el.setAttribute('title', name);
      el.setAttribute('aria-pressed', dark ? 'true' : 'false');
    }
    el.addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      applyTheme(next);
      try { localStorage.setItem(TKEY, next); } catch (e) {}
      label();
    });
    listeners.push(label);
    label();
    return el;
  };

  /* a small, quiet switch: shows the language you are not reading */
  window.langSwitch = function (cls) {
    var el = document.createElement('button');
    el.type = 'button';
    el.className = 'langsw ' + (cls || '');
    /* the accessible name starts with the visible label, so it still names the control
       for screen readers without breaking speech-input matching */
    el.textContent = lang === 'ar' ? 'EN' : 'ع';
    el.setAttribute('aria-label', el.textContent + (lang === 'ar' ? ' · Switch to English' : ' · التبديل للعربية'));
    el.addEventListener('click', function () { set(lang === 'ar' ? 'en' : 'ar'); });
    return el;
  };
})();
