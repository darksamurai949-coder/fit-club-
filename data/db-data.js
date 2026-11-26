// Копия db.json, чтобы сайт работал при открытии index.html двойным щелчком (без сервера)
window.FITCLUB_DB = {
  "clients": [
    {
      "id": 1,
      "full_name": "Иванов Иван Петрович",
      "birth_date": "1990-03-14",
      "phone": "+7 (916) 123-45-67",
      "email": "ivanov@example.com",
      "password_hash": "d3dec3f35387156495cbc21471313f87155f878f3435b693f50077c2be479033"
    },
    {
      "id": 2,
      "full_name": "Петрова Анна Сергеевна",
      "birth_date": "1995-07-22",
      "phone": "+7 (903) 234-56-78",
      "email": "petrova@example.com",
      "password_hash": "d3dec3f35387156495cbc21471313f87155f878f3435b693f50077c2be479033"
    },
    {
      "id": 3,
      "full_name": "Сидоров Алексей Викторович",
      "birth_date": "1988-11-05",
      "phone": "+7 (925) 345-67-89",
      "email": "sidorov@example.com",
      "password_hash": "d3dec3f35387156495cbc21471313f87155f878f3435b693f50077c2be479033"
    },
    {
      "id": 4,
      "full_name": "Смирнова Ольга Дмитриевна",
      "birth_date": "1992-01-30",
      "phone": "+7 (916) 456-78-90",
      "email": "smirnova@example.com",
      "password_hash": "d3dec3f35387156495cbc21471313f87155f878f3435b693f50077c2be479033"
    },
    {
      "id": 5,
      "full_name": "Козлов Максим Андреевич",
      "birth_date": "2001-09-18",
      "phone": "+7 (999) 567-89-01",
      "email": "kozlov@example.com",
      "password_hash": "d3dec3f35387156495cbc21471313f87155f878f3435b693f50077c2be479033"
    }
  ],
  "subscription_types": [
    {
      "id": 1,
      "name": "Разовое посещение",
      "duration_days": 1,
      "price": 500
    },
    {
      "id": 2,
      "name": "Месяц",
      "duration_days": 30,
      "price": 2800
    },
    {
      "id": 3,
      "name": "3 месяца",
      "duration_days": 90,
      "price": 7200
    },
    {
      "id": 4,
      "name": "Год",
      "duration_days": 365,
      "price": 24000
    }
  ],
  "subscriptions": [
    {
      "id": 1,
      "client_id": 1,
      "type_id": 4,
      "staff_id": 1,
      "start_date": "2026-03-02",
      "end_date": "2027-03-02",
      "status": "активен"
    },
    {
      "id": 2,
      "client_id": 3,
      "type_id": 2,
      "staff_id": 1,
      "start_date": "2026-09-15",
      "end_date": "2026-10-15",
      "status": "истёк"
    },
    {
      "id": 3,
      "client_id": 5,
      "type_id": 2,
      "staff_id": 1,
      "start_date": "2026-10-12",
      "end_date": "2026-11-11",
      "status": "истёк"
    },
    {
      "id": 4,
      "client_id": 2,
      "type_id": 3,
      "staff_id": 1,
      "start_date": "2026-10-25",
      "end_date": "2027-01-23",
      "status": "активен"
    },
    {
      "id": 5,
      "client_id": 4,
      "type_id": 2,
      "staff_id": 1,
      "start_date": "2026-11-10",
      "end_date": "2026-12-10",
      "status": "заморожен"
    },
    {
      "id": 6,
      "client_id": 5,
      "type_id": 2,
      "staff_id": 1,
      "start_date": "2026-11-12",
      "end_date": "2026-12-12",
      "status": "активен"
    }
  ],
  "visits": [
    {
      "id": 1,
      "client_id": 3,
      "staff_id": 3,
      "visit_datetime": "2026-09-18T20:00"
    },
    {
      "id": 2,
      "client_id": 3,
      "staff_id": 2,
      "visit_datetime": "2026-09-29T19:30"
    },
    {
      "id": 3,
      "client_id": 1,
      "staff_id": 2,
      "visit_datetime": "2026-10-05T18:10"
    },
    {
      "id": 4,
      "client_id": 5,
      "staff_id": 3,
      "visit_datetime": "2026-10-14T17:00"
    },
    {
      "id": 5,
      "client_id": 1,
      "staff_id": 3,
      "visit_datetime": "2026-10-19T08:30"
    },
    {
      "id": 6,
      "client_id": 2,
      "staff_id": 2,
      "visit_datetime": "2026-10-27T12:00"
    },
    {
      "id": 7,
      "client_id": 5,
      "staff_id": 2,
      "visit_datetime": "2026-10-28T17:30"
    },
    {
      "id": 8,
      "client_id": 1,
      "staff_id": 2,
      "visit_datetime": "2026-11-02T19:00"
    },
    {
      "id": 9,
      "client_id": 2,
      "staff_id": 3,
      "visit_datetime": "2026-11-03T18:20"
    },
    {
      "id": 10,
      "client_id": 4,
      "staff_id": 2,
      "visit_datetime": "2026-11-11T10:00"
    },
    {
      "id": 11,
      "client_id": 2,
      "staff_id": 3,
      "visit_datetime": "2026-11-11T18:00"
    },
    {
      "id": 12,
      "client_id": 5,
      "staff_id": 2,
      "visit_datetime": "2026-11-13T17:10"
    },
    {
      "id": 13,
      "client_id": 1,
      "staff_id": 3,
      "visit_datetime": "2026-11-16T07:40"
    },
    {
      "id": 14,
      "client_id": 1,
      "staff_id": 2,
      "visit_datetime": "2026-11-24T18:00",
      "training_id": 1
    },
    {
      "id": 15,
      "client_id": 2,
      "staff_id": 3,
      "visit_datetime": "2026-11-25T19:00",
      "training_id": 2
    }
  ],
  "staff": [
    {
      "id": 1,
      "full_name": "Морозова Елена Андреевна",
      "login": "admin",
      "password_hash": "d3dec3f35387156495cbc21471313f87155f878f3435b693f50077c2be479033",
      "role": "администратор"
    },
    {
      "id": 2,
      "full_name": "Соколов Артём Игоревич",
      "login": "trainer1",
      "password_hash": "d3dec3f35387156495cbc21471313f87155f878f3435b693f50077c2be479033",
      "role": "тренер",
      "photo": "img/trainers/trainer-2.jpg",
      "specialization": "Силовые тренировки, работа с весом"
    },
    {
      "id": 3,
      "full_name": "Волкова Мария Сергеевна",
      "login": "trainer2",
      "password_hash": "d3dec3f35387156495cbc21471313f87155f878f3435b693f50077c2be479033",
      "role": "тренер",
      "photo": "img/trainers/trainer-3.jpg",
      "specialization": "Функциональный тренинг, ягодичные и мобильность"
    }
  ],
  "trainings": [
    {
      "id": 1,
      "trainer_id": 2,
      "start": "2026-11-24T18:00",
      "duration_min": 60,
      "title": "Силовая тренировка",
      "capacity": 6,
      "status": "запланирована"
    },
    {
      "id": 2,
      "trainer_id": 3,
      "start": "2026-11-25T19:00",
      "duration_min": 60,
      "title": "Функциональный тренинг",
      "capacity": 8,
      "status": "запланирована"
    },
    {
      "id": 3,
      "trainer_id": 3,
      "start": "2026-11-26T18:30",
      "duration_min": 60,
      "title": "Ягодичная тренировка",
      "capacity": 8,
      "status": "запланирована"
    },
    {
      "id": 4,
      "trainer_id": 2,
      "start": "2026-11-26T20:00",
      "duration_min": 45,
      "title": "Круговая тренировка",
      "capacity": 10,
      "status": "запланирована"
    },
    {
      "id": 5,
      "trainer_id": 3,
      "start": "2026-11-26T08:00",
      "duration_min": 60,
      "title": "Утренняя тренировка",
      "capacity": 6,
      "status": "запланирована"
    },
    {
      "id": 6,
      "trainer_id": 2,
      "start": "2026-11-27T18:00",
      "duration_min": 60,
      "title": "Силовая тренировка",
      "capacity": 6,
      "status": "запланирована"
    },
    {
      "id": 7,
      "trainer_id": 3,
      "start": "2026-11-27T19:30",
      "duration_min": 60,
      "title": "Функциональный тренинг",
      "capacity": 8,
      "status": "запланирована"
    },
    {
      "id": 8,
      "trainer_id": 2,
      "start": "2026-11-28T11:00",
      "duration_min": 60,
      "title": "Силовая тренировка",
      "capacity": 6,
      "status": "запланирована"
    },
    {
      "id": 9,
      "trainer_id": 3,
      "start": "2026-11-28T12:30",
      "duration_min": 60,
      "title": "Стретчинг и мобильность",
      "capacity": 10,
      "status": "запланирована"
    },
    {
      "id": 10,
      "trainer_id": 2,
      "start": "2026-11-30T18:00",
      "duration_min": 60,
      "title": "Силовая тренировка",
      "capacity": 6,
      "status": "запланирована"
    },
    {
      "id": 11,
      "trainer_id": 3,
      "start": "2026-11-30T19:30",
      "duration_min": 60,
      "title": "Функциональный тренинг",
      "capacity": 8,
      "status": "запланирована"
    },
    {
      "id": 12,
      "trainer_id": 3,
      "start": "2026-12-01T18:30",
      "duration_min": 60,
      "title": "Ягодичная тренировка",
      "capacity": 8,
      "status": "запланирована"
    },
    {
      "id": 13,
      "trainer_id": 2,
      "start": "2026-12-01T20:00",
      "duration_min": 45,
      "title": "Круговая тренировка",
      "capacity": 10,
      "status": "запланирована"
    },
    {
      "id": 14,
      "trainer_id": 3,
      "start": "2026-12-01T08:00",
      "duration_min": 60,
      "title": "Утренняя тренировка",
      "capacity": 6,
      "status": "запланирована"
    },
    {
      "id": 15,
      "trainer_id": 2,
      "start": "2026-12-02T18:00",
      "duration_min": 60,
      "title": "Силовая тренировка",
      "capacity": 6,
      "status": "запланирована"
    },
    {
      "id": 16,
      "trainer_id": 3,
      "start": "2026-12-02T08:00",
      "duration_min": 60,
      "title": "Утренняя тренировка",
      "capacity": 6,
      "status": "запланирована"
    },
    {
      "id": 17,
      "trainer_id": 3,
      "start": "2026-12-03T18:30",
      "duration_min": 60,
      "title": "Ягодичная тренировка",
      "capacity": 8,
      "status": "запланирована"
    },
    {
      "id": 18,
      "trainer_id": 2,
      "start": "2026-12-03T20:00",
      "duration_min": 45,
      "title": "Круговая тренировка",
      "capacity": 10,
      "status": "запланирована"
    },
    {
      "id": 19,
      "trainer_id": 3,
      "start": "2026-12-03T08:00",
      "duration_min": 60,
      "title": "Утренняя тренировка",
      "capacity": 6,
      "status": "запланирована"
    },
    {
      "id": 20,
      "trainer_id": 2,
      "start": "2026-12-04T18:00",
      "duration_min": 60,
      "title": "Силовая тренировка",
      "capacity": 6,
      "status": "запланирована"
    },
    {
      "id": 21,
      "trainer_id": 3,
      "start": "2026-12-04T19:30",
      "duration_min": 60,
      "title": "Функциональный тренинг",
      "capacity": 8,
      "status": "запланирована"
    },
    {
      "id": 22,
      "trainer_id": 2,
      "start": "2026-12-05T11:00",
      "duration_min": 60,
      "title": "Силовая тренировка",
      "capacity": 6,
      "status": "запланирована"
    },
    {
      "id": 23,
      "trainer_id": 3,
      "start": "2026-12-05T12:30",
      "duration_min": 60,
      "title": "Стретчинг и мобильность",
      "capacity": 10,
      "status": "запланирована"
    },
    {
      "id": 24,
      "trainer_id": 2,
      "start": "2026-12-07T18:00",
      "duration_min": 60,
      "title": "Силовая тренировка",
      "capacity": 6,
      "status": "запланирована"
    },
    {
      "id": 25,
      "trainer_id": 3,
      "start": "2026-12-07T19:30",
      "duration_min": 60,
      "title": "Функциональный тренинг",
      "capacity": 8,
      "status": "запланирована"
    },
    {
      "id": 26,
      "trainer_id": 3,
      "start": "2026-12-08T18:30",
      "duration_min": 60,
      "title": "Ягодичная тренировка",
      "capacity": 8,
      "status": "запланирована"
    },
    {
      "id": 27,
      "trainer_id": 2,
      "start": "2026-12-08T20:00",
      "duration_min": 45,
      "title": "Круговая тренировка",
      "capacity": 10,
      "status": "запланирована"
    },
    {
      "id": 28,
      "trainer_id": 3,
      "start": "2026-12-08T08:00",
      "duration_min": 60,
      "title": "Утренняя тренировка",
      "capacity": 6,
      "status": "запланирована"
    },
    {
      "id": 29,
      "trainer_id": 2,
      "start": "2026-12-09T18:00",
      "duration_min": 60,
      "title": "Силовая тренировка",
      "capacity": 6,
      "status": "запланирована"
    },
    {
      "id": 30,
      "trainer_id": 3,
      "start": "2026-12-09T08:00",
      "duration_min": 60,
      "title": "Утренняя тренировка",
      "capacity": 6,
      "status": "запланирована"
    },
    {
      "id": 31,
      "trainer_id": 3,
      "start": "2026-12-10T18:30",
      "duration_min": 60,
      "title": "Ягодичная тренировка",
      "capacity": 8,
      "status": "запланирована"
    },
    {
      "id": 32,
      "trainer_id": 2,
      "start": "2026-12-10T20:00",
      "duration_min": 45,
      "title": "Круговая тренировка",
      "capacity": 10,
      "status": "запланирована"
    },
    {
      "id": 33,
      "trainer_id": 3,
      "start": "2026-12-10T08:00",
      "duration_min": 60,
      "title": "Утренняя тренировка",
      "capacity": 6,
      "status": "запланирована"
    }
  ],
  "bookings": [
    {
      "id": 1,
      "training_id": 1,
      "client_id": 1,
      "status": "посещено",
      "created_at": "2026-11-20T12:00",
      "cancelled_by": null,
      "visit_id": 14
    },
    {
      "id": 2,
      "training_id": 1,
      "client_id": 2,
      "status": "отменена",
      "created_at": "2026-11-20T12:00",
      "cancelled_by": "client"
    },
    {
      "id": 3,
      "training_id": 2,
      "client_id": 2,
      "status": "посещено",
      "created_at": "2026-11-20T12:00",
      "cancelled_by": null,
      "visit_id": 15
    },
    {
      "id": 4,
      "training_id": 2,
      "client_id": 1,
      "status": "пропущено",
      "created_at": "2026-11-20T12:00",
      "cancelled_by": null
    },
    {
      "id": 5,
      "training_id": 3,
      "client_id": 1,
      "status": "записан",
      "created_at": "2026-11-20T12:00",
      "cancelled_by": null
    },
    {
      "id": 6,
      "training_id": 3,
      "client_id": 2,
      "status": "записан",
      "created_at": "2026-11-20T12:00",
      "cancelled_by": null
    },
    {
      "id": 7,
      "training_id": 4,
      "client_id": 5,
      "status": "записан",
      "created_at": "2026-11-20T12:00",
      "cancelled_by": null
    },
    {
      "id": 8,
      "training_id": 7,
      "client_id": 1,
      "status": "записан",
      "created_at": "2026-11-20T12:00",
      "cancelled_by": null
    }
  ]
};
