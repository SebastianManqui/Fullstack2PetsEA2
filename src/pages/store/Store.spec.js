// src/pages/store/Store.spec.js
import React, { useState } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';

// --- COMPONENTES SIMPLES PARA LAS PRUEBAS ---
const Titulo = () => <h1>Tienda PETS</h1>;

const ListaMascotas = () => (
  <ul>
    <li>Perros</li>
    <li>Gatos</li>
  </ul>
);

const AlertaError = ({ visible }) => (
  <div>{visible && <p>Error al iniciar sesión</p>}</div>
);

const BotonSimple = ({ texto, onClick }) => (
  <button onClick={onClick}>{texto}</button>
);

const CampoTexto = () => {
  const [texto, setTexto] = useState('');
  return (
    <input 
      aria-label="nombre"
      value={texto} 
      onChange={(e) => setTexto(e.target.value)} 
    />
  );
};

const FormularioLogin = ({ onSubmit }) => (
  <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
    <button type="submit">Ingresar</button>
  </form>
);

// --- SUITE DE 10 PRUEBAS UNITARIAS ---
describe('10 Pruebas Unitarias Simples - PETS', () => {

  // 1. RENDERIZADO
  it('1. Renderiza un título en pantalla', () => {
    render(<Titulo />);
    expect(screen.getByText('Tienda PETS')).not.toBeNull();
  });

  it('2. Renderiza elementos de una lista', () => {
    render(<ListaMascotas />);
    expect(screen.getByText('Perros')).not.toBeNull();
    expect(screen.getByText('Gatos')).not.toBeNull();
  });

  it('3. Renderizado condicional: Oculta el mensaje cuando es false', () => {
    render(<AlertaError visible={false} />);
    expect(screen.queryByText('Error al iniciar sesión')).toBeNull();
  });

  it('4. Renderizado condicional: Muestra el mensaje cuando es true', () => {
    render(<AlertaError visible={true} />);
    expect(screen.getByText('Error al iniciar sesión')).not.toBeNull();
  });

  // 2. PROPIEDADES (PROPS)
  it('5. Props: Recibe y muestra la etiqueta del botón', () => {
    render(<BotonSimple texto="Comprar Ahora" />);
    expect(screen.getByText('Comprar Ahora')).not.toBeNull();
  });

  it('6. Props: Ejecuta la función onClick recibida', () => {
    const spy = jasmine.createSpy('onClick');
    render(<BotonSimple texto="Agregar" onClick={spy} />);
    fireEvent.click(screen.getByText('Agregar'));
    expect(spy).toHaveBeenCalledTimes(1);
  });

  // 3. ESTADO (STATE)
  it('7. Estado: Inicia con el campo de texto vacío', () => {
    render(<CampoTexto />);
    const input = screen.getByLabelText('nombre');
    expect(input.value).toBe('');
  });

  it('8. Estado: Actualiza el valor del input al escribir', () => {
    render(<CampoTexto />);
    const input = screen.getByLabelText('nombre');
    fireEvent.change(input, { target: { value: 'Comida Gato' } });
    expect(input.value).toBe('Comida Gato');
  });

  // 4. EVENTOS
  it('9. Eventos: Simula un clic directo en un botón', () => {
    const spy = jasmine.createSpy('onClick');
    render(<button onClick={spy}>Enviar</button>);
    fireEvent.click(screen.getByText('Enviar'));
    expect(spy).toHaveBeenCalled();
  });

  it('10. Eventos: Simula el envío (submit) de un formulario', () => {
    const spy = jasmine.createSpy('onSubmit');
    render(<FormularioLogin onSubmit={spy} />);
    fireEvent.click(screen.getByText('Ingresar'));
    expect(spy).toHaveBeenCalled();
  });

});