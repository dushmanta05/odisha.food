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
        "cascadeDelete": true,
        "collectionId": "pbc_4081397366",
        "help": "",
        "hidden": false,
        "id": "relation3560450551",
        "maxSelect": 1,
        "minSelect": 0,
        "name": "food",
        "presentable": false,
        "required": true,
        "system": false,
        "type": "relation"
      },
      {
        "help": "",
        "hidden": false,
        "id": "number3146699310",
        "max": null,
        "min": 1,
        "name": "step_number",
        "onlyInt": true,
        "presentable": false,
        "required": true,
        "system": false,
        "type": "number"
      },
      {
        "convertURLs": false,
        "help": "",
        "hidden": false,
        "id": "editor2075844950",
        "maxSize": 4000,
        "name": "instruction",
        "presentable": false,
        "required": true,
        "system": false,
        "type": "editor"
      },
      {
        "help": "",
        "hidden": false,
        "id": "file3309110367",
        "maxSelect": 1,
        "maxSize": 10485760,
        "mimeTypes": [
          "image/jpeg",
          "image/png",
          "image/webp",
          "image/avif"
        ],
        "name": "image",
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
    "id": "pbc_2872147007",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_preparation_steps_food_step` ON `preparation_steps` (`food`, `step_number`)"
    ],
    "listRule": "food.status = \"published\"",
    "name": "preparation_steps",
    "system": false,
    "type": "base",
    "updateRule": null,
    "viewRule": "food.status = \"published\""
  });

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_2872147007");

  return app.delete(collection);
})
