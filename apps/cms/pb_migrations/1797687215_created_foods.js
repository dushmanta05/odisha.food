/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = new Collection({
    "createRule": null,
    "deleteRule": null,
    "fields": [
      {
        "autogeneratePattern": "[a-z0-9]{15}",
        "help": "",
        "hidden": false,
        "id": "text3208210256",
        "max": 15,
        "min": 15,
        "name": "id",
        "pattern": "^[a-z0-9]+$",
        "presentable": false,
        "primaryKey": true,
        "required": true,
        "system": true,
        "type": "text"
      },
      {
        "autogeneratePattern": "",
        "help": "",
        "hidden": false,
        "id": "text1579384326",
        "max": 160,
        "min": 0,
        "name": "name",
        "pattern": "",
        "presentable": true,
        "primaryKey": false,
        "required": true,
        "system": false,
        "type": "text"
      },
      {
        "autogeneratePattern": "",
        "help": "",
        "hidden": false,
        "id": "text3303211234",
        "max": 160,
        "min": 0,
        "name": "name_odia",
        "pattern": "",
        "presentable": false,
        "primaryKey": false,
        "required": false,
        "system": false,
        "type": "text"
      },
      {
        "autogeneratePattern": "",
        "help": "",
        "hidden": false,
        "id": "text2560465762",
        "max": 160,
        "min": 0,
        "name": "slug",
        "pattern": "^[a-z0-9]+(?:-[a-z0-9]+)*$",
        "presentable": false,
        "primaryKey": false,
        "required": true,
        "system": false,
        "type": "text"
      },
      {
        "help": "",
        "hidden": false,
        "id": "select105650625",
        "maxSelect": 1,
        "name": "category",
        "presentable": false,
        "required": true,
        "system": false,
        "type": "select",
        "values": [
          "sweet",
          "snack",
          "main",
          "rice",
          "dal",
          "drink",
          "pickle",
          "festive",
          "tribal"
        ]
      },
      {
        "autogeneratePattern": "",
        "help": "",
        "hidden": false,
        "id": "text2615518641",
        "max": 300,
        "min": 0,
        "name": "short_description",
        "pattern": "",
        "presentable": false,
        "primaryKey": false,
        "required": false,
        "system": false,
        "type": "text"
      },
      {
        "convertURLs": false,
        "help": "",
        "hidden": false,
        "id": "editor1843675174",
        "maxSize": 0,
        "name": "description",
        "presentable": false,
        "required": false,
        "system": false,
        "type": "editor"
      },
      {
        "convertURLs": false,
        "help": "",
        "hidden": false,
        "id": "editor3228709462",
        "maxSize": 0,
        "name": "significance",
        "presentable": false,
        "required": false,
        "system": false,
        "type": "editor"
      },
      {
        "help": "",
        "hidden": false,
        "id": "file2366146245",
        "maxSelect": 1,
        "maxSize": 10485760,
        "mimeTypes": [
          "image/jpeg",
          "image/png",
          "image/webp",
          "image/avif"
        ],
        "name": "cover",
        "presentable": false,
        "protected": false,
        "required": false,
        "system": false,
        "thumbs": [
          "400x0",
          "800x0",
          "1200x0",
          "1600x0"
        ],
        "type": "file"
      },
      {
        "help": "",
        "hidden": false,
        "id": "file1194031162",
        "maxSelect": 8,
        "maxSize": 10485760,
        "mimeTypes": [
          "image/jpeg",
          "image/png",
          "image/webp",
          "image/avif"
        ],
        "name": "gallery",
        "presentable": false,
        "protected": false,
        "required": false,
        "system": false,
        "thumbs": [
          "400x0",
          "800x0",
          "1200x0",
          "1600x0"
        ],
        "type": "file"
      },
      {
        "cascadeDelete": false,
        "collectionId": "pbc_214498884",
        "help": "",
        "hidden": false,
        "id": "relation1759713500",
        "maxSelect": 999,
        "minSelect": 1,
        "name": "districts",
        "presentable": false,
        "required": true,
        "system": false,
        "type": "relation"
      },
      {
        "cascadeDelete": false,
        "collectionId": "pbc_3947130592",
        "help": "",
        "hidden": false,
        "id": "relation2406451320",
        "maxSelect": 999,
        "minSelect": 0,
        "name": "festivals",
        "presentable": false,
        "required": false,
        "system": false,
        "type": "relation"
      },
      {
        "cascadeDelete": false,
        "collectionId": "pbc_3146854971",
        "help": "",
        "hidden": false,
        "id": "relation1264587087",
        "maxSelect": 999,
        "minSelect": 0,
        "name": "ingredients",
        "presentable": false,
        "required": false,
        "system": false,
        "type": "relation"
      },
      {
        "convertURLs": false,
        "help": "",
        "hidden": false,
        "id": "editor3529336306",
        "maxSize": 0,
        "name": "sources",
        "presentable": false,
        "required": false,
        "system": false,
        "type": "editor"
      },
      {
        "help": "",
        "hidden": false,
        "id": "select2063623452",
        "maxSelect": 1,
        "name": "status",
        "presentable": false,
        "required": true,
        "system": false,
        "type": "select",
        "values": [
          "draft",
          "published"
        ]
      },
      {
        "help": "",
        "hidden": false,
        "id": "bool1007901140",
        "name": "featured",
        "presentable": false,
        "required": false,
        "system": false,
        "type": "bool"
      },
      {
        "autogeneratePattern": "",
        "help": "",
        "hidden": false,
        "id": "text482438910",
        "max": 200,
        "min": 0,
        "name": "credit",
        "pattern": "",
        "presentable": false,
        "primaryKey": false,
        "required": false,
        "system": false,
        "type": "text"
      },
      {
        "hidden": false,
        "id": "autodate2990389176",
        "name": "created",
        "onCreate": true,
        "onUpdate": false,
        "presentable": false,
        "system": false,
        "type": "autodate"
      },
      {
        "hidden": false,
        "id": "autodate3332085495",
        "name": "updated",
        "onCreate": true,
        "onUpdate": true,
        "presentable": false,
        "system": false,
        "type": "autodate"
      }
    ],
    "id": "pbc_4081397366",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_foods_slug` ON `foods` (`slug`)"
    ],
    "listRule": "status = \"published\"",
    "name": "foods",
    "system": false,
    "type": "base",
    "updateRule": null,
    "viewRule": "status = \"published\""
  });

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_4081397366");

  return app.delete(collection);
})
